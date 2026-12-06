import { STATUS_META } from "@/lib/constants";
import type { ConversationStatus } from "@/types/database";

export function StatusBadge({ status }: { status: ConversationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotColor}`} />
      <span>{meta.label}</span>
    </span>
  );
}
