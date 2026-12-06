"use client";

import { useEffect, useState } from "react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRelativeTime, getInitials } from "@/lib/constants";
import type { ConversationWithCustomer } from "@/types/database";

interface CustomerDetailsPanelProps {
  conversation: ConversationWithCustomer | null;
  otherConversations: ConversationWithCustomer[];
  isUpdatingBlock: boolean;
  onToggleBlockCustomer: () => Promise<void>;
  onSelectConversation: (id: string) => void;
  onCloseMobile?: () => void;
}

export function CustomerDetailsPanel({
  conversation,
  otherConversations,
  isUpdatingBlock,
  onToggleBlockCustomer,
  onSelectConversation,
  onCloseMobile,
}: CustomerDetailsPanelProps) {
  const [confirmingBlock, setConfirmingBlock] = useState(false);

  useEffect(() => {
    setConfirmingBlock(false);
  }, [conversation?.customer_id, conversation?.customer?.is_blocked]);
  if (!conversation) {
    return (
      <aside className="flex h-full w-full flex-col items-center justify-center border-l border-slate-200 bg-white px-6 text-center">
        <div className="animate-fade-up mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-700/10">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
          </svg>
        </div>
        <p className="animate-fade-up text-xs font-medium text-slate-400">
          Customer profile appears here when a conversation is selected.
        </p>
      </aside>
    );
  }

  const customer = conversation.customer;
  const customerName = customer?.name ?? "Unknown Customer";
  const isBlocked = Boolean(customer?.is_blocked);

  return (
    <aside className="flex h-full w-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-b from-white to-slate-50/60 px-4 py-3.5">
        <h2 className="font-brand text-base font-bold tracking-tight text-slate-900">
          Customer details
        </h2>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-600 active:scale-90 xl:hidden"
            aria-label="Close customer details"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        ) : null}
      </div>

      <div className="stagger thin-scrollbar flex-1 space-y-6 overflow-y-auto p-4">
        {/* Identity */}
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white shadow-lg ring-4 transition-all duration-300 ${isBlocked
                ? "bg-rose-600 shadow-rose-600/25 ring-rose-100"
                : "bg-gradient-to-br from-teal-600 to-teal-950 shadow-teal-900/25 ring-teal-100"
              }`}
          >
            {getInitials(customerName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-slate-900">
                {customerName}
              </p>
              {isBlocked ? (
                <span className="inline-flex shrink-0 items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                  Blocked
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500">
              Customer since{" "}
              {customer?.created_at
                ? new Date(customer.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
                : "—"}
            </p>
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-shadow duration-200 hover:shadow-sm">
          <div className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
            </svg>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-slate-400">Phone</dt>
              <dd className="mt-0.5 text-xs font-medium text-slate-800">
                {customer?.phone || "Not provided"}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5 border-t border-slate-200/70 pt-2.5">
            <svg
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-slate-400">Email</dt>
              <dd className="mt-0.5 truncate text-xs font-medium text-slate-800">
                {customer?.email || "Not provided"}
              </dd>
            </div>
          </div>
        </div>

        {/* Block / Unblock Control */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          {isBlocked ? (
            <div className="animate-pop-in space-y-2.5">
              <p className="text-xs leading-relaxed text-rose-700">
                This customer is blocked and cannot send new messages via web
                chat.
              </p>
              <button
                type="button"
                disabled={isUpdatingBlock}
                onClick={() => void onToggleBlockCustomer()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-all duration-200 hover:-translate-y-px hover:bg-slate-100 hover:shadow-sm active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUpdatingBlock ? "Updating..." : "Unblock customer"}
              </button>
            </div>
          ) : confirmingBlock ? (
            <div className="animate-pop-in space-y-2.5">
              <p className="text-xs font-medium text-slate-800">
                Block {customerName}? They will not be able to send messages.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isUpdatingBlock}
                  onClick={() => void onToggleBlockCustomer()}
                  className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-rose-600/25 transition-all duration-200 hover:bg-rose-700 active:scale-95 disabled:opacity-60"
                >
                  {isUpdatingBlock ? "Blocking..." : "Confirm block"}
                </button>
                <button
                  type="button"
                  disabled={isUpdatingBlock}
                  onClick={() => setConfirmingBlock(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:bg-slate-50 active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingBlock(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition-all duration-200 hover:-translate-y-px hover:bg-rose-100/70 hover:shadow-sm active:translate-y-0 active:scale-[0.98]"
            >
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
                <circle cx="12" cy="12" r="10" />
                <path d="m4.9 4.9 14.2 14.2" />
              </svg>
              <span>Block customer</span>
            </button>
          )}
        </div>

        {/* Other Conversations */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700">
              Other conversations
            </h3>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-700/15">
              {otherConversations.length}
            </span>
          </div>

          {otherConversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center">
              <p className="text-xs text-slate-500">
                No other conversations for this customer.
              </p>
            </div>
          ) : (
            <ul className="stagger-list space-y-2">
              {otherConversations.map((other) => (
                <li key={other.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(other.id)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50/40 hover:shadow-md hover:shadow-teal-900/5 active:translate-y-0 active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ChannelBadge channel={other.channel} compact />
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(other.last_message_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-slate-600">
                      {other.last_message_preview ?? "No messages yet"}
                    </p>
                    <div className="mt-2">
                      <StatusBadge status={other.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}