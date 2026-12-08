import type { StayListBadgeStatus } from "@/lib/dto/stays";
import { cn } from "@/lib/utils";

const META: Record<StayListBadgeStatus, { label: string; dot: string; text: string }> = {
  ACTIVE: { label: "In-house", dot: "bg-status-occupied", text: "text-foreground" },
  DUE_OUT: { label: "Due out", dot: "bg-status-due", text: "text-status-due font-semibold" },
  CHECKED_OUT: {
    label: "Checked out",
    dot: "bg-transparent ring-1 ring-inset ring-muted-foreground/60",
    text: "text-muted-foreground",
  },
  CANCELLED: {
    label: "Cancelled",
    dot: "bg-transparent ring-1 ring-inset ring-muted-foreground/40",
    text: "text-muted-foreground line-through decoration-muted-foreground/50",
  },
};

export function StayStatusBadge({ status }: { status: StayListBadgeStatus }) {
  const meta = META[status];
  return (
    <span
      data-testid="stay-status-badge"
      data-status={status}
      className={cn("inline-flex items-center gap-1.5 text-xs whitespace-nowrap", meta.text)}
    >
      <span className={cn("size-2 shrink-0 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}
