"use client";

import { ChannelBadge } from "@/components/ChannelBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRelativeTime, getInitials } from "@/lib/constants";
import type {
  Channel,
  ConversationStatus,
  ConversationWithCustomer,
} from "@/types/database";

interface ConversationListProps {
  conversations: ConversationWithCustomer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  channelFilter: Channel | "all";
  onChannelFilterChange: (channel: Channel | "all") => void;
  statusFilter: ConversationStatus | "all";
  onStatusFilterChange: (status: ConversationStatus | "all") => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  isLoading: boolean;
  onClearFilters: () => void;
}

const CHANNEL_OPTIONS: Array<{ value: Channel | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "web", label: "Web" },
];

const STATUS_OPTIONS: Array<{ value: ConversationStatus | "all"; label: string }> =
  [
    { value: "all", label: "All statuses" },
    { value: "open", label: "Open" },
    { value: "pending", label: "Pending" },
    { value: "resolved", label: "Resolved" },
  ];

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  channelFilter,
  onChannelFilterChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  isLoading,
  onClearFilters,
}: ConversationListProps) {
  const hasActiveFilter =
    channelFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <aside className="flex h-full w-full flex-col bg-white">
      {/* Search & Filters */}
      <div className="space-y-3 border-b border-slate-100 bg-gradient-to-b from-white to-slate-50/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-brand text-base font-bold tracking-tight text-slate-900">
            Conversations
          </h2>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-700/15 transition-all duration-300">
            {conversations.length}
          </span>
        </div>

        <div className="group relative">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-teal-700"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search customer or message..."
            aria-label="Search conversations"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none"
          />
        </div>

        {/* Channel Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {CHANNEL_OPTIONS.map((opt) => {
            const active = channelFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChannelFilterChange(opt.value)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all duration-200 active:scale-95 ${active
                    ? "bg-teal-800 text-white shadow-md shadow-teal-900/25"
                    : "bg-slate-100 text-slate-600 hover:-translate-y-px hover:bg-slate-200/80 hover:text-slate-900"
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs font-medium text-slate-500">
            Status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as ConversationStatus | "all")
            }
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-200 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:ring-4 focus:ring-teal-700/10 focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Conversation Items */}
      <div className="thin-scrollbar flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3 p-3.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse rounded-xl border border-slate-100 p-3"
              >
                <div className="flex items-center justify-between">
                  <div className="h-4 w-28 rounded bg-slate-200" />
                  <div className="h-3 w-10 rounded bg-slate-200" />
                </div>
                <div className="mt-2 h-3 w-full rounded bg-slate-100" />
                <div className="mt-2.5 flex gap-2">
                  <div className="h-5 w-16 rounded bg-slate-200" />
                  <div className="h-5 w-14 rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="animate-fade-up flex h-full flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-700/10">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              No conversations found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilter
                ? "Try adjusting your channel, status, or search filters."
                : "New customer messages will appear here automatically."}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-all hover:-translate-y-px hover:bg-slate-50 hover:shadow-sm active:scale-95"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="stagger-list space-y-1.5 p-2.5">
            {conversations.map((conv) => {
              const isSelected = conv.id === selectedId;
              const customerName = conv.customer?.name ?? "Unknown Customer";
              const previewText = conv.last_message_preview
                ? `${conv.last_message_sender === "agent" ? "You: " : ""}${conv.last_message_preview
                }`
                : "No messages yet";

              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    className={`group w-full rounded-xl p-3 text-left transition-all duration-200 ${isSelected
                        ? "bg-gradient-to-r from-teal-50 to-white shadow-sm ring-1 ring-teal-700/30"
                        : "hover:-translate-y-px hover:bg-slate-50 hover:shadow-sm active:scale-[0.99]"
                      }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all duration-200 ${isSelected
                            ? "bg-gradient-to-br from-teal-600 to-teal-900 text-white shadow-md shadow-teal-900/25"
                            : "bg-slate-100 text-slate-700 group-hover:bg-slate-200/80"
                          }`}
                      >
                        {getInitials(customerName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {customerName}
                            </span>
                            {conv.customer?.is_blocked ? (
                              <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.2 text-[10px] font-semibold text-rose-700">
                                Blocked
                              </span>
                            ) : null}
                          </div>
                          <span className="shrink-0 text-[11px] font-medium text-slate-400">
                            {formatRelativeTime(conv.last_message_at)}
                          </span>
                        </div>

                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {previewText}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <ChannelBadge channel={conv.channel} compact />
                          <StatusBadge status={conv.status} />
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}