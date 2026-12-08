import type { LucideIcon } from "lucide-react";
import { BedDouble, CircleCheck, Clock, Wrench } from "lucide-react";
import type { RoomStatus } from "@/lib/types";

export const STATUS_META: Record<
  RoomStatus,
  {
    label: string;
    icon: LucideIcon;
    badgeClass: string;
    cardClass: string;
    dotClass: string;
  }
> = {
  AVAILABLE: {
    label: "Available",
    icon: CircleCheck,
    badgeClass:
      "border-status-available/30 bg-status-available/10 text-emerald-700 dark:text-emerald-300",
    cardClass: "border-l-status-available bg-status-available/5",
    dotClass: "bg-status-available",
  },
  OCCUPIED: {
    label: "Occupied",
    icon: BedDouble,
    badgeClass: "border-status-occupied/30 bg-status-occupied/10 text-rose-700 dark:text-rose-300",
    cardClass: "border-l-status-occupied bg-status-occupied/5",
    dotClass: "bg-status-occupied",
  },
  DUE_OUT: {
    label: "Due out",
    icon: Clock,
    badgeClass: "border-status-due/30 bg-status-due/10 text-amber-800 dark:text-amber-300",
    cardClass: "border-l-status-due bg-status-due/5",
    dotClass: "bg-status-due",
  },
  MAINTENANCE: {
    label: "Maintenance",
    icon: Wrench,
    badgeClass:
      "border-status-maintenance/30 bg-status-maintenance/10 text-slate-700 dark:text-slate-300",
    cardClass: "border-l-status-maintenance bg-status-maintenance/5",
    dotClass: "bg-status-maintenance",
  },
};
