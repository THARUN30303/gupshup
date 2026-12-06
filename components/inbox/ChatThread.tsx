"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatMessageTimestamp, getInitials } from "@/lib/constants";
import type {
  ConversationStatus,
  ConversationWithCustomer,
  Message,
} from "@/types/database";

interface ChatThreadProps {
  conversation: ConversationWithCustomer | null;
  messages: Message[];
  isLoadingMessages: boolean;
  isSending: boolean;
  isUpdatingStatus: boolean;
  isUpdatingBlock: boolean;
  isDeletingConversation: boolean;
  onSendReply: (content: string) => Promise<boolean>;
  onStatusChange: (status: ConversationStatus) => Promise<void>;
  onToggleBlockCustomer: () => Promise<void>;
  onDeleteConversation: () => Promise<void>;
  onBackToList?: () => void;
  onOpenDetails?: () => void;
}

const STATUS_OPTIONS: ConversationStatus[] = ["open", "pending", "resolved"];

export function ChatThread({
  conversation,
  messages,
  isLoadingMessages,
  isSending,
  isUpdatingStatus,
  isUpdatingBlock,
  isDeletingConversation,
  onSendReply,
  onStatusChange,
  onToggleBlockCustomer,
  onDeleteConversation,
  onBackToList,
  onOpenDetails,
}: ChatThreadProps) {
  const [draft, setDraft] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Clear draft and delete prompt when switching conversations
  useEffect(() => {
    setDraft("");
    setConfirmingDelete(false);
  }, [conversation?.id]);

  // Scroll to newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.id, messages.length]);

  async function submitReply() {
    const ok = await onSendReply(draft);
    if (ok) {
      setDraft("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitReply();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isSending) {
        void submitReply();
      }
    }
  }

  if (!conversation) {
    return (
      <section className="chat-canvas flex h-full flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="animate-fade-up mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-teal-700 shadow-lg shadow-teal-900/5">
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <h3 className="animate-fade-up font-brand text-base font-bold text-slate-900">
          Select a conversation
        </h3>
        <p className="animate-fade-up mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
          Choose a thread from the left panel to view messages and reply across
          WhatsApp, SMS, Email, or Web Chat.
        </p>
      </section>
    );
  }

  const customerName = conversation.customer?.name ?? "Unknown Customer";
  const isCustomerBlocked = Boolean(conversation.customer?.is_blocked);

  return (
    <section className="chat-canvas flex h-full min-w-0 flex-1 flex-col">
      {/* Thread Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {onBackToList ? (
            <button
              type="button"
              onClick={onBackToList}
              className="rounded-xl border border-slate-200 p-1.5 text-slate-600 transition-all hover:bg-slate-50 active:scale-95 lg:hidden"
              aria-label="Back to conversation list"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          ) : null}

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-700 to-teal-950 text-xs font-semibold text-white shadow-md shadow-teal-900/20 ring-2 ring-teal-100">
            {getInitials(customerName)}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-brand truncate text-sm font-bold text-slate-900">
                {customerName}
              </h2>
              <ChannelBadge channel={conversation.channel} />
              {isCustomerBlocked ? (
                <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  Blocked
                </span>
              ) : null}
            </div>
            <p className="truncate text-xs text-slate-500">
              {conversation.customer?.email ??
                conversation.customer?.phone ??
                "Web visitor"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <StatusBadge status={conversation.status} />
            <label htmlFor="conversation-status" className="sr-only">
              Conversation status
            </label>
            <select
              id="conversation-status"
              value={conversation.status}
              disabled={isUpdatingStatus}
              onChange={(e) =>
                void onStatusChange(e.target.value as ConversationStatus)
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-200 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none disabled:opacity-50"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  Mark {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {confirmingDelete ? (
            <div className="animate-pop-in flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 shadow-sm">
              <span className="text-[11px] font-medium text-rose-700">
                Delete?
              </span>
              <button
                type="button"
                disabled={isDeletingConversation}
                onClick={() => void onDeleteConversation()}
                className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white transition-all hover:bg-rose-700 active:scale-95 disabled:opacity-60"
              >
                {isDeletingConversation ? "..." : "Yes"}
              </button>
              <button
                type="button"
                disabled={isDeletingConversation}
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-white"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label="Delete conversation"
              title="Delete conversation"
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition-all duration-200 hover:-translate-y-px hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" x2="10" y1="11" y2="17" />
                <line x1="14" x2="14" y1="11" y2="17" />
              </svg>
            </button>
          )}

          {onOpenDetails ? (
            <button
              type="button"
              onClick={onOpenDetails}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-95 xl:hidden"
            >
              Details
            </button>
          ) : null}
        </div>
      </header>

      {/* Message Stream */}
      <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {isLoadingMessages ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}
              >
                <div className="h-14 w-64 animate-pulse rounded-2xl bg-slate-200/70" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="animate-fade-up flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-semibold text-slate-700">
              No messages in this thread yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Send a reply below to start the conversation.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isAgent = message.sender === "agent";
            return (
              <div
                key={message.id}
                className={`animate-pop-in flex flex-col ${isAgent ? "items-end" : "items-start"
                  }`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed transition-shadow duration-200 ${isAgent
                      ? "rounded-br-md bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-md shadow-teal-900/20 hover:shadow-lg"
                      : "rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-200/80 hover:shadow-md"
                    }`}
                >
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
                <span className="mt-1.5 px-1 text-[11px] text-slate-400">
                  {isAgent ? "Agent" : customerName} ·{" "}
                  {formatMessageTimestamp(message.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Reply Composer */}
      {isCustomerBlocked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-200 bg-rose-50 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2 text-xs text-rose-800">
            <svg
              className="h-4 w-4 shrink-0 text-rose-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m4.9 4.9 14.2 14.2" />
            </svg>
            <span>
              <strong>{customerName}</strong> is blocked. Unblock to resume
              messaging.
            </span>
          </div>
          <button
            type="button"
            disabled={isUpdatingBlock}
            onClick={() => void onToggleBlockCustomer()}
            className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-all hover:-translate-y-px hover:bg-rose-100/60 active:scale-95 disabled:opacity-60"
          >
            {isUpdatingBlock ? "Unblocking..." : "Unblock customer"}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200/70 bg-white/90 p-3.5 backdrop-blur-md sm:px-5"
        >
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 transition-all duration-200 focus-within:border-teal-700 focus-within:bg-white focus-within:shadow-lg focus-within:shadow-teal-900/5 focus-within:ring-4 focus-within:ring-teal-700/10">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Reply to ${customerName} via ${conversation.channel}...`}
              aria-label="Reply message"
              className="w-full resize-none bg-transparent px-2 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] text-slate-400">
                Press Enter to send · Shift+Enter for new line
              </span>
              <button
                type="submit"
                disabled={isSending}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-teal-700 to-teal-800 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-teal-900/25 transition-all duration-200 hover:-translate-y-px hover:shadow-lg active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {isSending ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <span>Send reply</span>
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}