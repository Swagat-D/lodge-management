import { Bed, CheckCircle, Clock, XCircle } from "@phosphor-icons/react";
import type { StayListBadgeStatus } from "@/lib/dto/stays";
import { cn } from "@/lib/utils";

const META: Record<StayListBadgeStatus, { label: string; icon: typeof Bed; className: string }> = {
  ACTIVE: {
    label: "Active",
    icon: Bed,
    className: "border-status-occupied/30 bg-status-occupied/10 text-rose-700 dark:text-rose-400",
  },
  DUE_OUT: {
    label: "Due out",
    icon: Clock,
    className: "border-status-due/30 bg-status-due/10 text-amber-800 dark:text-amber-300",
  },
  CHECKED_OUT: {
    label: "Checked out",
    icon: CheckCircle,
    className:
      "border-status-available/30 bg-status-available/10 text-emerald-700 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    icon: XCircle,
    className:
      "border-status-maintenance/30 bg-status-maintenance/10 text-slate-700 dark:text-slate-300",
  },
};

export function StayStatusBadge({ status }: { status: StayListBadgeStatus }) {
  const meta = META[status];
  const Icon = meta.icon;
  return (
    <span
      data-testid="stay-status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        meta.className,
      )}
    >
      <Icon className="size-3.5" weight="regular" aria-hidden />
      {meta.label}
    </span>
  );
}
