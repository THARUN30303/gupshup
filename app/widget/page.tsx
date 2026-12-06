"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatMessageTimestamp } from "@/lib/constants";
import { useToast } from "@/components/ToastProvider";
import type { Message } from "@/types/database";

const STORAGE_KEY = "gupshup_widget_session_v1";

interface WidgetSession {
  conversationId: string;
  customerId: string;
  customerName: string;
}

export default function PublicWidgetPage() {
  const toast = useToast();

  const [session, setSession] = useState<WidgetSession | null>(null);
  const [agentUserEmail, setAgentUserEmail] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  // Pre-chat form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  // Active chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Restore saved chat session and block logged-in agents from acting as customers
  useEffect(() => {
    const supabase = createClient();
    let isMounted = true;

    async function initWidget() {
      try {
        const [{ data: authData }] = await Promise.all([
          supabase.auth.getUser(),
        ]);

        if (!isMounted) return;
        setAgentUserEmail(authData.user?.email ?? null);

        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as WidgetSession;
          if (parsed?.conversationId && parsed?.customerName) {
            setSession(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
          setIsHydrated(true);
        }
      }
    }

    void initWidget();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, authSession) => {
      setAgentUserEmail(authSession?.user?.email ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load existing messages & subscribe to Realtime updates when session is active
  useEffect(() => {
    if (!session?.conversationId) return;

    const supabase = createClient();
    let isMounted = true;

    async function loadMessages() {
      setIsLoadingMessages(true);
      const [{ data, error }, { data: customerData }] = await Promise.all([
        supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", session!.conversationId)
          .order("created_at", { ascending: true }),
        session!.customerId
          ? supabase
              .from("customers")
              .select("is_blocked")
              .eq("id", session!.customerId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (!isMounted) return;
      setIsLoadingMessages(false);

      if (customerData && typeof customerData.is_blocked === "boolean") {
        setIsBlocked(customerData.is_blocked);
      }

      if (error) {
        toast.error("Could not load chat history", error.message);
        return;
      }

      setMessages((data ?? []) as Message[]);
    }

    loadMessages();

    const channel = supabase
      .channel(`widget-messages-${session.conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${session.conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "customers",
          ...(session.customerId
            ? { filter: `id=eq.${session.customerId}` }
            : {}),
        },
        (payload) => {
          const updated = payload.new as { id?: string; is_blocked?: boolean };
          if (
            updated.id === session.customerId &&
            typeof updated.is_blocked === "boolean"
          ) {
            setIsBlocked(updated.is_blocked);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "conversations",
          filter: `id=eq.${session.conversationId}`,
        },
        () => {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          setSession(null);
          setMessages([]);
          setIsBlocked(false);
          setReplyText("");
          toast.info(
            "Conversation closed",
            "This chat thread was deleted by support."
          );
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          toast.error(
            "Realtime connection interrupted",
            "Refresh the page if new replies do not appear."
          );
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [session, toast]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleStartChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedMessage = firstMessage.trim();

    if (!trimmedName) {
      toast.error("Name required", "Please enter your name to start chatting.");
      return;
    }

    if (!trimmedMessage) {
      toast.error("Message required", "Please write a message to send.");
      return;
    }

    setIsStarting(true);
    try {
      const supabase = createClient();
      const {
        data: { user: activeAgent },
      } = await supabase.auth.getUser();

      if (activeAgent) {
        setAgentUserEmail(activeAgent.email ?? "Support Agent");
        toast.error(
          "Action blocked",
          "Logged-in agents cannot send customer messages."
        );
        return;
      }

      const now = new Date().toISOString();
      const trimmedEmail = email.trim();
      const trimmedPhone = phone.trim();

      if (trimmedEmail) {
        const { data: isAgentEmail } = await supabase.rpc("is_agent_email", {
          check_email: trimmedEmail,
        });
        if (isAgentEmail === true) {
          toast.error(
            "Agent email not allowed",
            "Support agents cannot start a customer chat with an agent email."
          );
          return;
        }
      }

      if (trimmedEmail || trimmedPhone) {
        const safeEmail = trimmedEmail.replace(/"/g, "");
        const safePhone = trimmedPhone.replace(/"/g, "");
        const filters = [
          safeEmail ? `email.eq."${safeEmail}"` : null,
          safePhone ? `phone.eq."${safePhone}"` : null,
        ]
          .filter(Boolean)
          .join(",");

        const { data: existingBlocked } = await supabase
          .from("customers")
          .select("id")
          .eq("is_blocked", true)
          .or(filters)
          .limit(1);

        if (existingBlocked && existingBlocked.length > 0) {
          toast.error(
            "Chat unavailable",
            "Your account has been blocked by support."
          );
          return;
        }
      }

      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .insert({
          name: trimmedName,
          email: trimmedEmail || null,
          phone: trimmedPhone || null,
        })
        .select("id, name")
        .single();

      if (customerError || !customer) {
        toast.error(
          "Could not start chat",
          customerError?.message ?? "Failed to create customer profile."
        );
        return;
      }

      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          customer_id: customer.id,
          channel: "web",
          status: "open",
          last_message_at: now,
        })
        .select("id")
        .single();

      if (convError || !conversation) {
        toast.error(
          "Could not open conversation",
          convError?.message ?? "Failed to create web conversation."
        );
        return;
      }

      const { data: message, error: msgError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversation.id,
          sender: "customer",
          content: trimmedMessage,
        })
        .select("*")
        .single();

      if (msgError) {
        toast.error("Could not send initial message", msgError.message);
        return;
      }

      const newSession: WidgetSession = {
        conversationId: conversation.id,
        customerId: customer.id,
        customerName: customer.name,
      };

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
      } catch {
        // Ignore storage errors
      }

      if (message) {
        setMessages([message as Message]);
      }
      setSession(newSession);
      setFirstMessage("");
      toast.success("Connected to support", "An agent will reply shortly.");
    } catch (err) {
      toast.error(
        "Unexpected error",
        err instanceof Error ? err.message : "Could not start chat."
      );
    } finally {
      setIsStarting(false);
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    if (isBlocked) {
      toast.error(
        "Chat blocked",
        "You have been blocked by support and cannot send messages."
      );
      return;
    }

    const trimmed = replyText.trim();
    if (!trimmed) {
      toast.error("Empty message", "Type a message before sending.");
      return;
    }

    setIsSending(true);
    try {
      const supabase = createClient();
      const {
        data: { user: activeAgent },
      } = await supabase.auth.getUser();

      if (activeAgent) {
        setAgentUserEmail(activeAgent.email ?? "Support Agent");
        toast.error(
          "Action blocked",
          "Logged-in agents cannot send customer messages."
        );
        return;
      }

      const now = new Date().toISOString();

      const { data: inserted, error: msgError } = await supabase
        .from("messages")
        .insert({
          conversation_id: session.conversationId,
          sender: "customer",
          content: trimmed,
        })
        .select("*")
        .single();

      if (msgError) {
        if (msgError.message.toLowerCase().includes("row-level security")) {
          setIsBlocked(true);
          toast.error(
            "Chat blocked",
            "You have been blocked by support and cannot send messages."
          );
          return;
        }
        toast.error("Message not sent", msgError.message);
        return;
      }

      const { error: convUpdateError } = await supabase
        .from("conversations")
        .update({ last_message_at: now })
        .eq("id", session.conversationId);

      if (convUpdateError) {
        toast.error(
          "Could not update conversation timestamp",
          convUpdateError.message
        );
      }

      if (inserted) {
        setMessages((prev) =>
          prev.some((m) => m.id === inserted.id)
            ? prev
            : [...prev, inserted as Message]
        );
      }
      setReplyText("");
    } catch (err) {
      toast.error(
        "Send failed",
        err instanceof Error ? err.message : "Unable to send message."
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleResetSession() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSession(null);
    setMessages([]);
    setIsBlocked(false);
    setReplyText("");
  }

  async function handleSignOutAgent() {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error("Sign out failed", error.message);
        return;
      }
      setAgentUserEmail(null);
      toast.success("Signed out", "You can now test the widget as a customer.");
    } catch (err) {
      toast.error(
        "Sign out failed",
        err instanceof Error ? err.message : "Try again."
      );
    }
  }

  // Shared style tokens (styling only)
  const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none";
  const labelClass = "mb-1.5 block text-[13px] font-medium text-slate-700";

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-4 py-8"
      style={{
        backgroundColor: "#eef3f2",
        backgroundImage:
          "radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="animate-fade-up w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl shadow-teal-950/10 ring-1 ring-teal-950/10">
        {/* Widget Header */}
        <header className="flex items-center justify-between gap-3 bg-[#0f3f3c] px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-teal-50 ring-2 ring-teal-800">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-teal-900 bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-tight">
                GupShup Support
              </h1>
              <p className="text-xs text-teal-200">
                Web chat, agents online
              </p>
            </div>
          </div>

          {session && !agentUserEmail ? (
            <button
              type="button"
              onClick={handleResetSession}
              className="shrink-0 rounded-full border border-teal-600 px-3 py-1.5 text-xs font-medium text-teal-50 transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              New chat
            </button>
          ) : null}
        </header>

        {!isHydrated || isCheckingAuth ? (
          <div className="flex h-96 items-center justify-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-teal-700 motion-reduce:animate-none" />
          </div>
        ) : agentUserEmail ? (
          <div className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" x2="12" y1="8" y2="12" />
                <line x1="12" x2="12.01" y1="16" y2="16" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Signed in as Support Agent
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                You are logged in as{" "}
                <span className="font-medium text-slate-900">
                  {agentUserEmail}
                </span>
                . Agents cannot message their own company as a customer.
              </p>
              <p className="mt-2 text-xs text-slate-500">
                To demo live customer chat alongside your inbox, open{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                  /widget
                </code>{" "}
                in an Incognito/Private window or on another device.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <Link
                href="/inbox"
                className="flex w-full items-center justify-center rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-900"
              >
                Go to Agent Inbox
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOutAgent()}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Sign out to test as customer
              </button>
            </div>
          </div>
        ) : !session ? (
          /* Pre-chat customer intake form */
          <form onSubmit={handleStartChat} className="space-y-5 p-6">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                Start a conversation
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Messages route directly to our unified support inbox.
              </p>
            </div>

            <div>
              <label htmlFor="widget-name" className={labelClass}>
                Your name *
              </label>
              <input
                id="widget-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kabir Verma"
                className={fieldClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="widget-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="widget-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kabir@example.com"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="widget-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="widget-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 00000"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="widget-message" className={labelClass}>
                How can we help? *
              </label>
              <textarea
                id="widget-message"
                rows={4}
                required
                value={firstMessage}
                onChange={(e) => setFirstMessage(e.target.value)}
                placeholder="Write your question..."
                className={`${fieldClass} resize-none leading-relaxed`}
              />
            </div>

            <button
              type="submit"
              disabled={isStarting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-900 focus-visible:ring-4 focus-visible:ring-teal-700/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isStarting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none" />
                  <span>Starting chat...</span>
                </>
              ) : (
                "Send message"
              )}
            </button>
          </form>
        ) : (
          /* Live Customer Chat Thread */
          <div className="flex h-[480px] flex-col">
            <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-5 py-2.5 text-xs text-slate-500">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 text-[10px] font-semibold text-teal-800">
                {session.customerName.charAt(0).toUpperCase()}
              </span>
              <span>
                Chatting as{" "}
                <span className="font-medium text-slate-800">
                  {session.customerName}
                </span>
              </span>
            </div>

            <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto bg-[#f6f9f8] px-4 py-5">
              {isLoadingMessages ? (
                <div className="flex h-full items-center justify-center">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-700 motion-reduce:animate-none" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-400">
                  No messages yet. Send a note below to start.
                </div>
              ) : (
                messages.map((msg) => {
                  const isCustomer = msg.sender === "customer";
                  return (
                    <div
                      key={msg.id}
                      className={`animate-pop-in flex flex-col ${isCustomer ? "items-end" : "items-start"
                        }`}
                    >
                      <div
                        className={`max-w-[82%] px-4 py-2.5 text-sm leading-relaxed ${isCustomer
                            ? "rounded-2xl rounded-br-md bg-teal-800 text-white"
                            : "rounded-2xl rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-200"
                          }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                      </div>
                      <span className="mt-1.5 px-1 text-[11px] text-slate-400">
                        {isCustomer ? "You" : "Support Agent"},{" "}
                        {formatMessageTimestamp(msg.created_at)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={threadEndRef} />
            </div>

            {isBlocked ? (
              <div className="border-t border-rose-200 bg-rose-50 px-5 py-3.5 text-center text-xs font-medium text-rose-700">
                Support has blocked this chat. You can no longer send messages.
              </div>
            ) : (
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex h-10 min-w-[4.25rem] items-center justify-center rounded-full bg-teal-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-900 focus-visible:ring-4 focus-visible:ring-teal-700/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSending ? "..." : "Send"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      <p className="mt-5 text-xs text-slate-500">
        Support agent?{" "}
        <Link
          href="/inbox"
          className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
        >
          Open agent inbox
        </Link>
      </p>
    </main>
  );
}
