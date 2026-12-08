"use client";

import { cn } from "@/lib/utils";
import type { RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";

type StatusBadgeProps = {
  status: RoomStatus;
  size?: "sm" | "md";
};

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      data-testid="status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold",
        meta.badgeClass,
        size === "sm" && "px-1.5 text-[11px]",
      )}
    >
      <Icon className="size-3.5" weight="regular" aria-hidden />
      {meta.label}
    </span>
  );
}
