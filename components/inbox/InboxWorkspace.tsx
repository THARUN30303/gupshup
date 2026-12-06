"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";
import { ConversationList } from "@/components/inbox/ConversationList";
import { ChatThread } from "@/components/inbox/ChatThread";
import { CustomerDetailsPanel } from "@/components/inbox/CustomerDetailsPanel";
import type {
  Channel,
  Conversation,
  ConversationStatus,
  ConversationWithCustomer,
  Customer,
  Message,
} from "@/types/database";

interface InboxWorkspaceProps {
  agentEmail: string;
}

interface RawConversationRow extends Conversation {
  customer: Customer | Customer[] | null;
  messages?: Pick<Message, "id" | "content" | "sender" | "created_at">[];
}

function normalizeConversationRow(
  row: RawConversationRow
): ConversationWithCustomer | null {
  const customer = Array.isArray(row.customer)
    ? row.customer[0]
    : row.customer;

  if (!customer) return null;

  const sortedMessages = [...(row.messages ?? [])].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const latest = sortedMessages[0];

  return {
    id: row.id,
    customer_id: row.customer_id,
    channel: row.channel,
    status: row.status,
    assigned_to: row.assigned_to,
    last_message_at: row.last_message_at,
    created_at: row.created_at,
    customer,
    last_message_preview: latest?.content ?? null,
    last_message_sender: latest?.sender ?? null,
  };
}

function sortByRecent(
  items: ConversationWithCustomer[]
): ConversationWithCustomer[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.last_message_at).getTime() -
      new Date(a.last_message_at).getTime()
  );
}

export function InboxWorkspace({ agentEmail }: InboxWorkspaceProps) {
  const router = useRouter();
  const toast = useToast();

  const [conversations, setConversations] = useState<
    ConversationWithCustomer[]
  >([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const [channelFilter, setChannelFilter] = useState<Channel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ConversationStatus | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingBlock, setIsUpdatingBlock] = useState(false);
  const [isDeletingConversation, setIsDeletingConversation] = useState(false);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  // Mobile responsive view control
  const [mobilePane, setMobilePane] = useState<"list" | "chat" | "details">(
    "list"
  );

  const selectedIdRef = useRef<string | null>(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const messagesCacheRef = useRef<Record<string, Message[]>>({});

  const fetchSingleConversation = useCallback(
    async (conversationId: string) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("conversations")
        .select(
          `
          id,
          customer_id,
          channel,
          status,
          assigned_to,
          last_message_at,
          created_at,
          customer:customers (
            id,
            name,
            phone,
            email,
            is_blocked,
            blocked_at,
            created_at
          ),
          messages (
            id,
            content,
            sender,
            created_at
          )
        `
        )
        .eq("id", conversationId)
        .single();

      if (error || !data) return;

      const typedRow = data as unknown as RawConversationRow;
      if (typedRow.messages && typedRow.messages.length > 0) {
        const fetchedMsgs: Message[] = [...typedRow.messages]
          .sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()
          )
          .map((m) => ({
            id: m.id,
            conversation_id: typedRow.id,
            sender: m.sender,
            content: m.content,
            created_at: m.created_at,
          }));
        messagesCacheRef.current[typedRow.id] = fetchedMsgs;
        if (selectedIdRef.current === typedRow.id) {
          setMessages(fetchedMsgs);
        }
      }

      const normalized = normalizeConversationRow(typedRow);
      if (!normalized) return;

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === normalized.id);
        const updated = exists
          ? prev.map((c) => (c.id === normalized.id ? normalized : c))
          : [normalized, ...prev];
        return sortByRecent(updated);
      });
    },
    []
  );

  // Initial fetch of all conversations
  useEffect(() => {
    const supabase = createClient();
    let isMounted = true;

    async function loadConversations() {
      setIsLoadingConversations(true);
      const { data, error } = await supabase
        .from("conversations")
        .select(
          `
          id,
          customer_id,
          channel,
          status,
          assigned_to,
          last_message_at,
          created_at,
          customer:customers (
            id,
            name,
            phone,
            email,
            is_blocked,
            blocked_at,
            created_at
          ),
          messages (
            id,
            content,
            sender,
            created_at
          )
        `
        )
        .order("last_message_at", { ascending: false });

      if (!isMounted) return;
      setIsLoadingConversations(false);

      if (error) {
        toast.error("Failed to load conversations", error.message);
        return;
      }

      const normalized = ((data ?? []) as unknown as RawConversationRow[])
        .map((row) => {
          const item = normalizeConversationRow(row);
          if (item && row.messages && row.messages.length > 0) {
            messagesCacheRef.current[row.id] = [...row.messages]
              .sort(
                (a, b) =>
                  new Date(a.created_at).getTime() -
                  new Date(b.created_at).getTime()
              )
              .map((m) => ({
                id: m.id,
                conversation_id: row.id,
                sender: m.sender,
                content: m.content,
                created_at: m.created_at,
              }));
          }
          return item;
        })
        .filter((c): c is ConversationWithCustomer => c !== null);

      const sorted = sortByRecent(normalized);
      setConversations(sorted);
      const initialId =
        sorted.find((c) => c.last_message_preview !== null)?.id ??
        sorted[0]?.id ??
        null;
      setSelectedId((prev) => {
        const nextId = prev ?? initialId;
        if (!nextId) {
          setIsLoadingMessages(false);
        } else if (messagesCacheRef.current[nextId]) {
          setMessages(messagesCacheRef.current[nextId]);
        }
        return nextId;
      });
    }

    void loadConversations();

    return () => {
      isMounted = false;
    };
  }, [toast]);

  // Fetch messages whenever selected conversation changes
  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      setIsLoadingMessages(false);
      return;
    }

    const cached = messagesCacheRef.current[selectedId];
    if (cached && cached.length > 0) {
      setMessages(cached);
    }

    const supabase = createClient();
    let isMounted = true;

    async function loadMessages() {
      if (!cached || cached.length === 0) {
        setIsLoadingMessages(true);
      }
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", selectedId!)
        .order("created_at", { ascending: true });

      if (!isMounted) return;
      setIsLoadingMessages(false);

      if (error) {
        toast.error("Failed to load messages", error.message);
        return;
      }

      const loaded = (data ?? []) as Message[];
      if (loaded.length > 0 || !cached) {
        messagesCacheRef.current[selectedId!] = loaded;
        setMessages(loaded);
      }
    }

    void loadMessages();

    return () => {
      isMounted = false;
    };
  }, [selectedId, toast]);

  // Subscribe to Realtime changes across messages and conversations
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("inbox-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const incoming = payload.new as Message;

          // Update cache & append to active chat thread if currently open
          const existingCached =
            messagesCacheRef.current[incoming.conversation_id] ?? [];
          if (!existingCached.some((m) => m.id === incoming.id)) {
            messagesCacheRef.current[incoming.conversation_id] = [
              ...existingCached,
              incoming,
            ];
          }

          if (incoming.conversation_id === selectedIdRef.current) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              return [...prev, incoming];
            });
          }

          // Update conversation preview & sort order
          let foundInList = false;
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === incoming.conversation_id);
            foundInList = exists;
            if (!exists) return prev;

            const updated = prev.map((c) =>
              c.id === incoming.conversation_id
                ? {
                  ...c,
                  last_message_at: incoming.created_at,
                  last_message_preview: incoming.content,
                  last_message_sender: incoming.sender,
                }
                : c
            );
            return sortByRecent(updated);
          });

          if (!foundInList) {
            void fetchSingleConversation(incoming.conversation_id);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversations" },
        (payload) => {
          const inserted = payload.new as Conversation;
          void fetchSingleConversation(inserted.id);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversations" },
        (payload) => {
          const updatedConv = payload.new as Conversation;
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === updatedConv.id);
            if (!exists) return prev;

            const mapped = prev.map((c) =>
              c.id === updatedConv.id
                ? {
                  ...c,
                  status: updatedConv.status,
                  assigned_to: updatedConv.assigned_to,
                  last_message_at: updatedConv.last_message_at,
                }
                : c
            );
            return sortByRecent(mapped);
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "conversations" },
        (payload) => {
          const deletedId = (payload.old as { id?: string })?.id;
          if (!deletedId) return;

          setConversations((prev) => {
            const remaining = prev.filter((c) => c.id !== deletedId);
            if (selectedIdRef.current === deletedId) {
              setSelectedId(remaining[0]?.id ?? null);
              setMessages([]);
            }
            return remaining;
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "customers" },
        (payload) => {
          const updatedCustomer = payload.new as Customer;
          setConversations((prev) =>
            prev.map((c) =>
              c.customer_id === updatedCustomer.id
                ? { ...c, customer: updatedCustomer }
                : c
            )
          );
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setIsRealtimeConnected(true);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setIsRealtimeConnected(false);
          toast.error(
            "Realtime sync issue",
            "Live updates paused. Refresh if needed."
          );
        } else if (status === "CLOSED") {
          setIsRealtimeConnected(false);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSingleConversation, toast]);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (channelFilter !== "all" && conv.channel !== channelFilter) {
        return false;
      }
      if (statusFilter !== "all" && conv.status !== statusFilter) {
        return false;
      }
      if (query) {
        const nameMatch = conv.customer?.name.toLowerCase().includes(query);
        const emailMatch = conv.customer?.email?.toLowerCase().includes(query);
        const previewMatch = conv.last_message_preview
          ?.toLowerCase()
          .includes(query);
        if (!nameMatch && !emailMatch && !previewMatch) {
          return false;
        }
      }
      return true;
    });
  }, [conversations, channelFilter, statusFilter, searchQuery]);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId]
  );

  const otherCustomerConversations = useMemo(() => {
    if (!selectedConversation) return [];
    return conversations.filter(
      (c) =>
        c.customer_id === selectedConversation.customer_id &&
        c.id !== selectedConversation.id
    );
  }, [conversations, selectedConversation]);

  function handleSelectConversation(id: string) {
    const cached = messagesCacheRef.current[id];
    if (cached) {
      setMessages(cached);
      setIsLoadingMessages(false);
    } else {
      setMessages([]);
      setIsLoadingMessages(true);
    }
    setSelectedId(id);
    setMobilePane("chat");
  }

  function handleClearFilters() {
    setChannelFilter("all");
    setStatusFilter("all");
    setSearchQuery("");
  }

  async function handleSendReply(content: string): Promise<boolean> {
    if (!selectedConversation) return false;

    if (selectedConversation.customer?.is_blocked) {
      toast.error(
        "Customer is blocked",
        "Unblock this customer before sending a reply."
      );
      return false;
    }

    const trimmed = content.trim();
    if (!trimmed) {
      toast.error("Cannot send empty message", "Type a reply first.");
      return false;
    }

    setIsSending(true);
    try {
      const supabase = createClient();
      const now = new Date().toISOString();

      const { data: insertedMessage, error: msgError } = await supabase
        .from("messages")
        .insert({
          conversation_id: selectedConversation.id,
          sender: "agent",
          content: trimmed,
        })
        .select("*")
        .single();

      if (msgError) {
        toast.error("Failed to send reply", msgError.message);
        return false;
      }

      const { error: convError } = await supabase
        .from("conversations")
        .update({ last_message_at: now })
        .eq("id", selectedConversation.id);

      if (convError) {
        toast.error("Could not update conversation timestamp", convError.message);
      }

      if (insertedMessage) {
        const typedMsg = insertedMessage as Message;
        const prevCached =
          messagesCacheRef.current[selectedConversation.id] ?? [];
        if (!prevCached.some((m) => m.id === typedMsg.id)) {
          messagesCacheRef.current[selectedConversation.id] = [
            ...prevCached,
            typedMsg,
          ];
        }
        setMessages((prev) =>
          prev.some((m) => m.id === typedMsg.id) ? prev : [...prev, typedMsg]
        );
        setConversations((prev) =>
          sortByRecent(
            prev.map((c) =>
              c.id === selectedConversation.id
                ? {
                  ...c,
                  last_message_at: typedMsg.created_at,
                  last_message_preview: typedMsg.content,
                  last_message_sender: "agent",
                }
                : c
            )
          )
        );
      }

      return true;
    } catch (err) {
      toast.error(
        "Unexpected error sending reply",
        err instanceof Error ? err.message : "Try again."
      );
      return false;
    } finally {
      setIsSending(false);
    }
  }

  async function handleStatusChange(nextStatus: ConversationStatus) {
    if (!selectedConversation || selectedConversation.status === nextStatus) {
      return;
    }

    setIsUpdatingStatus(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("conversations")
        .update({ status: nextStatus })
        .eq("id", selectedConversation.id);

      if (error) {
        toast.error("Failed to update status", error.message);
        return;
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === selectedConversation.id ? { ...c, status: nextStatus } : c
        )
      );
      toast.success("Status updated", `Conversation marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(
        "Status update failed",
        err instanceof Error ? err.message : "Try again."
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleToggleBlockCustomer() {
    if (!selectedConversation?.customer) return;

    const targetCustomer = selectedConversation.customer;
    const nextBlocked = !targetCustomer.is_blocked;
    const blockedAt = nextBlocked ? new Date().toISOString() : null;

    setIsUpdatingBlock(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("customers")
        .update({
          is_blocked: nextBlocked,
          blocked_at: blockedAt,
        })
        .eq("id", targetCustomer.id);

      if (error) {
        toast.error(
          nextBlocked
            ? "Failed to block customer"
            : "Failed to unblock customer",
          error.message
        );
        return;
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.customer_id === targetCustomer.id
            ? {
              ...c,
              customer: {
                ...c.customer,
                is_blocked: nextBlocked,
                blocked_at: blockedAt,
              },
            }
            : c
        )
      );

      toast.success(
        nextBlocked ? "Customer blocked" : "Customer unblocked",
        nextBlocked
          ? `${targetCustomer.name} can no longer send new web messages.`
          : `${targetCustomer.name} can send messages again.`
      );
    } catch (err) {
      toast.error(
        "Block action failed",
        err instanceof Error ? err.message : "Try again."
      );
    } finally {
      setIsUpdatingBlock(false);
    }
  }

  async function handleDeleteConversation() {
    if (!selectedConversation) return;

    const targetId = selectedConversation.id;
    const customerName =
      selectedConversation.customer?.name ?? "this customer";

    setIsDeletingConversation(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("conversations")
        .delete()
        .eq("id", targetId);

      if (error) {
        toast.error("Failed to delete conversation", error.message);
        return;
      }

      delete messagesCacheRef.current[targetId];
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== targetId);
        if (selectedIdRef.current === targetId) {
          const nextId = remaining[0]?.id ?? null;
          setSelectedId(nextId);
          setMessages(nextId ? (messagesCacheRef.current[nextId] ?? []) : []);
        }
        return remaining;
      });
      setMobilePane("list");
      toast.success(
        "Conversation deleted",
        `Removed chat thread with ${customerName}.`
      );
    } catch (err) {
      toast.error(
        "Delete failed",
        err instanceof Error ? err.message : "Try again."
      );
    } finally {
      setIsDeletingConversation(false);
    }
  }

  async function handleSignOut() {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error("Sign out failed", error.message);
        return;
      }
      router.push("/login");
      router.refresh();
    } catch (err) {
      toast.error(
        "Sign out error",
        err instanceof Error ? err.message : "Try again."
      );
    }
  }

  return (
    <div
      className="flex h-screen flex-col overflow-hidden"
      style={{
        backgroundColor: "#eef3f2",
        backgroundImage:
          "radial-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 1px), radial-gradient(circle at 85% 0%, rgba(13, 148, 136, 0.10), transparent 45%)",
        backgroundSize: "24px 24px, 100% 100%",
      }}
    >
      {/* Top Workspace Header */}
      <header className="animate-fade-up flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#0b2f2d] via-[#0f3f3c] to-[#115e59] px-4 text-white shadow-lg shadow-teal-950/20 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-brand text-xl font-bold tracking-[-0.05em] text-white">
              Gup<span className="text-gradient">Shup</span>
            </span>
            <span className="hidden text-xs text-teal-600 sm:inline">/</span>
            <span className="hidden text-xs font-medium text-teal-100/80 sm:inline">
              Unified Inbox
            </span>
          </div>

          <span
            className={`ml-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all duration-300 ${isRealtimeConnected
                ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-200 shadow-[0_0_14px_rgba(52,211,153,0.25)]"
                : "border-white/15 bg-white/10 text-teal-100/75"
              }`}
          >
            <span className="relative flex h-2 w-2">
              {isRealtimeConnected ? (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              ) : null}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${isRealtimeConnected ? "bg-emerald-400" : "bg-teal-200/60"
                  }`}
              />
            </span>
            {isRealtimeConnected ? "Live" : "Connecting"}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/widget"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-teal-600/80 bg-teal-900/60 px-3 py-1.5 text-xs font-medium text-teal-50 transition-all duration-200 hover:-translate-y-px hover:bg-teal-800 hover:shadow-md hover:shadow-black/20 active:translate-y-0 active:scale-[0.97] sm:inline-flex"
          >
            <span>Open web widget</span>
            <svg
              className="h-3.5 w-3.5 text-teal-200"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" x2="21" y1="14" y2="3" />
            </svg>
          </Link>

          <span className="hidden max-w-44 truncate rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-teal-100 md:inline">
            {agentEmail}
          </span>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-white/20 active:translate-y-0 active:scale-[0.97]"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* 3-Column Floating Panel Workspace */}
      <div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden p-2.5 sm:gap-3 sm:p-3">
        {/* Left Column: Conversation List */}
        <div
          className={`animate-fade-up h-full w-full shrink-0 overflow-hidden rounded-2xl bg-white shadow-xl shadow-teal-950/5 ring-1 ring-teal-950/10 lg:block lg:w-80 xl:w-[340px] ${mobilePane === "list" ? "block" : "hidden"
            }`}
          style={{ animationDelay: "60ms" }}
        >
          <ConversationList
            conversations={filteredConversations}
            selectedId={selectedId}
            onSelect={handleSelectConversation}
            channelFilter={channelFilter}
            onChannelFilterChange={setChannelFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            isLoading={isLoadingConversations}
            onClearFilters={handleClearFilters}
          />
        </div>

        {/* Middle Column: Chat Thread */}
        <div
          className={`animate-fade-up h-full min-w-0 flex-1 overflow-hidden rounded-2xl bg-white shadow-xl shadow-teal-950/5 ring-1 ring-teal-950/10 lg:flex ${mobilePane === "chat" ? "flex" : "hidden"
            }`}
          style={{ animationDelay: "130ms" }}
        >
          <ChatThread
            conversation={selectedConversation}
            messages={messages}
            isLoadingMessages={isLoadingMessages}
            isSending={isSending}
            isUpdatingStatus={isUpdatingStatus}
            isUpdatingBlock={isUpdatingBlock}
            isDeletingConversation={isDeletingConversation}
            onSendReply={handleSendReply}
            onStatusChange={handleStatusChange}
            onToggleBlockCustomer={handleToggleBlockCustomer}
            onDeleteConversation={handleDeleteConversation}
            onBackToList={() => setMobilePane("list")}
            onOpenDetails={() => setMobilePane("details")}
          />
        </div>

        {/* Right Column: Customer Details */}
        <div
          className={`animate-fade-up h-full w-full shrink-0 overflow-hidden rounded-2xl bg-white shadow-xl shadow-teal-950/5 ring-1 ring-teal-950/10 xl:block xl:w-80 ${mobilePane === "details" ? "block" : "hidden"
            }`}
          style={{ animationDelay: "200ms" }}
        >
          <CustomerDetailsPanel
            conversation={selectedConversation}
            otherConversations={otherCustomerConversations}
            isUpdatingBlock={isUpdatingBlock}
            onToggleBlockCustomer={handleToggleBlockCustomer}
            onSelectConversation={handleSelectConversation}
            onCloseMobile={() => setMobilePane("chat")}
          />
        </div>
      </div>
    </div>
  );
}