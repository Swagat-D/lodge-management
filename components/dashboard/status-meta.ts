"use client";

import type { Icon } from "@phosphor-icons/react";
import { Bed, CheckCircle, Clock, Wrench } from "@phosphor-icons/react";
import type { RoomStatus } from "@/lib/types";

/**
 * Single source for status label, icon and colours. Status tokens are AA-safe text colours,
 * so `textClass` works on paper and on the soft tints in `cardClass`.
 */
export const STATUS_META: Record<
  RoomStatus,
  {
    label: string;
    shortLabel: string;
    icon: Icon;
    badgeClass: string;
    cardClass: string;
    dotClass: string;
    textClass: string;
  }
> = {
  AVAILABLE: {
    label: "Available",
    shortLabel: "Free",
    icon: CheckCircle,
    badgeClass: "border-status-available/25 bg-status-available/8 text-status-available",
    cardClass: "bg-card border-border hover:border-status-available/45",
    dotClass: "bg-status-available",
    textClass: "text-status-available",
  },
  OCCUPIED: {
    label: "Occupied",
    shortLabel: "Occupied",
    icon: Bed,
    badgeClass: "border-status-occupied/25 bg-status-occupied/8 text-status-occupied",
    cardClass:
      "bg-status-occupied/[0.045] border-status-occupied/22 hover:border-status-occupied/45",
    dotClass: "bg-status-occupied",
    textClass: "text-status-occupied",
  },
  DUE_OUT: {
    label: "Due out",
    shortLabel: "Due out",
    icon: Clock,
    badgeClass: "border-status-due/30 bg-status-due/10 text-status-due",
    cardClass:
      "bg-[color-mix(in_oklch,var(--status-due)_7%,var(--card))] border-status-due/30 hover:border-status-due/55",
    dotClass: "bg-status-due",
    textClass: "text-status-due",
  },
  MAINTENANCE: {
    label: "Maintenance",
    shortLabel: "Repair",
    icon: Wrench,
    badgeClass: "border-status-maintenance/30 bg-status-maintenance/8 text-status-maintenance",
    cardClass: "hatch bg-paper border-dashed border-status-maintenance/40",
    dotClass: "bg-status-maintenance",
    textClass: "text-status-maintenance",
  },
};
