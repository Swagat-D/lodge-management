"use client";

import { useState, type ReactNode } from "react";
import type { GuestRegisterRow } from "@/lib/dto/reports";
import { maskIdNumber } from "@/lib/reports/mask-id";
import { formatDateTime } from "@/lib/utils/dates";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { nightsBetween } from "@/components/rooms/stay-helpers";

function words(value: string): string {
  const text = value.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function statusText(status: string): string {
  if (status === "ACTIVE") return "In-house";
  if (status === "CHECKED_OUT") return "Checked out";
  return words(status);
}

type GuestDetailsSheetProps = {
  row: GuestRegisterRow | null;
  timezone: string;
  onOpenChange: (open: boolean) => void;
};

/** Read-only view of one register entry: the guest, their ID and their stay. */
export function GuestDetailsSheet({ row, timezone, onOpenChange }: GuestDetailsSheetProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <ResponsiveSheet
      open={Boolean(row)}
      onOpenChange={(open) => {
        if (!open) setRevealed(false);
        onOpenChange(open);
      }}
      title={row?.fullName ?? "Guest"}
      description={row ? `Room ${row.roomNumber} · ${row.floorName} floor` : undefined}
    >
      {row ? (
        <div className="space-y-4 text-sm" data-testid="guest-details">
          <Section
            title="Guest"
            items={[
              ["Name", row.fullName],
              [
                "Phone",
                <a key="p" href={`tel:${row.phone}`} className="text-brand">
                  {row.phone}
                </a>,
              ],
              ["Gender", row.gender ? words(row.gender) : null],
              ["Age", row.age != null ? String(row.age) : null],
              ["Nationality", row.nationality],
              ["Address", row.address],
              ["Role in stay", row.isPrimary ? "Primary guest" : "Accompanying guest"],
            ]}
          />
          <Section
            title="ID"
            items={[
              ["Type", words(row.idType)],
              [
                "Number",
                <span key="id" className="inline-flex items-center gap-2">
                  <span className="font-mono text-[13px]" data-testid="guest-details-id">
                    {revealed ? row.idNumber : maskIdNumber(row.idNumber)}
                  </span>
                  <button
                    type="button"
                    className="text-brand -my-2 min-h-11 px-1 text-[13px] font-medium"
                    aria-pressed={revealed}
                    onClick={() => setRevealed((v) => !v)}
                  >
                    {revealed ? "Hide" : "Show"}
                  </button>
                </span>,
              ],
            ]}
          />
          <Section
            title="Stay"
            items={[
              ["Room", `${row.roomNumber} · ${row.floorName}`],
              ["Status", statusText(row.status)],
              ["Checked in", formatDateTime(row.checkInAt, timezone)],
              [
                "Checked out",
                row.checkOutAt ? formatDateTime(row.checkOutAt, timezone) : "Still staying",
              ],
              [
                "Nights",
                row.checkOutAt
                  ? String(nightsBetween(row.checkInAt, row.checkOutAt, timezone))
                  : null,
              ],
            ]}
          />
        </div>
      ) : null}
    </ResponsiveSheet>
  );
}

function Section({ title, items }: { title: string; items: [string, ReactNode | null][] }) {
  const shown = items.filter(([, value]) => value !== null && value !== "");
  return (
    <section>
      <h3 className="text-muted-foreground mb-1.5 text-xs font-medium">{title}</h3>
      <dl className="divide-border divide-y rounded-xl border">
        {shown.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 px-3 py-2.5">
            <dt className="text-muted-foreground shrink-0">{label}</dt>
            <dd className="min-w-0 text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
