"use client";

import {
  ArrowsLeftRight,
  Bed,
  Buildings,
  DownloadSimple,
  GearSix,
  LinkSimple,
  SignIn,
  UserGear,
} from "@phosphor-icons/react";
import { TZDate } from "@date-fns/tz";
import { format, isToday, isYesterday } from "date-fns";
import type { AuditView } from "@/lib/dto/audit";
import type { AuditCategory } from "@/lib/utils/audit-labels";
import { formatDateTime } from "@/lib/utils/dates";
import { AuditActionBadge } from "@/components/audit/audit-table";
import { cn } from "@/lib/utils";

type AuditTimelineProps = {
  items: AuditView[];
  timezone: string;
};

const CATEGORY_ICON: Record<AuditCategory, typeof Bed> = {
  stay: Bed,
  layout: Buildings,
  user: UserGear,
  share: LinkSimple,
  auth: SignIn,
  settings: GearSix,
  export: DownloadSimple,
};

function dayLabel(iso: string, timezone: string): string {
  const date = new TZDate(new Date(iso), timezone);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "d MMM yyyy");
}

function dayKey(iso: string, timezone: string): string {
  return format(new TZDate(new Date(iso), timezone), "yyyy-MM-dd");
}

export function AuditTimeline({ items, timezone }: AuditTimelineProps) {
  const groups: { key: string; label: string; rows: AuditView[] }[] = [];
  for (const item of items) {
    const key = dayKey(item.at, timezone);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.rows.push(item);
    } else {
      groups.push({ key, label: dayLabel(item.at, timezone), rows: [item] });
    }
  }

  return (
    <div className="space-y-6" data-testid="audit-timeline">
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <h2 className="text-muted-foreground px-0.5 text-xs font-medium tracking-wide uppercase">
            {group.label}
          </h2>
          <ul className="border-border bg-card divide-border divide-y overflow-hidden rounded-xl border">
            {group.rows.map((row) => {
              const Icon = CATEGORY_ICON[row.category] ?? ArrowsLeftRight;
              return (
                <li
                  key={row.id}
                  data-testid={`audit-row-${row.id}`}
                  className="flex items-start gap-3 px-3.5 py-3"
                >
                  <span
                    className={cn(
                      "bg-paper mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border",
                    )}
                    aria-hidden
                  >
                    <Icon className="size-4" weight="regular" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AuditActionBadge
                        label={row.label}
                        category={row.category}
                        action={row.action}
                      />
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {formatDateTime(row.at, timezone)}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{row.summary}</p>
                    <p className="text-muted-foreground text-xs">{row.actorName}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
