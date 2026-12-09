"use client";

import { useState } from "react";
import { ChartBar } from "@phosphor-icons/react";
import type { ReportsPageData } from "@/lib/queries/reports";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { ExportMenu } from "@/components/reports/export-menu";
import { GuestRegisterTable } from "@/components/reports/guest-register-table";
import { RangePicker } from "@/components/reports/range-picker";
import { ReportKpis } from "@/components/reports/report-kpis";
import { RoomUtilisationTable } from "@/components/reports/room-utilisation-table";
import { cn } from "@/lib/utils";

type Tab = "register" | "rooms";

/** Month-end sheet: pick a period, read four numbers, check the register, export. */
export function ReportsScreen({ data }: { data: ReportsPageData }) {
  const { report, range, timezone, canSeeGuests, guestRegister, previous, tonight } = data;
  const hasRegister = canSeeGuests && guestRegister !== undefined;
  const [tab, setTab] = useState<Tab>(hasRegister ? "register" : "rooms");
  const empty =
    report.totals.totalRooms === 0 ||
    (report.totals.roomNights === 0 && report.totals.checkIns === 0);

  const tabs: { value: Tab; label: string; count: number }[] = [
    ...(hasRegister
      ? [{ value: "register" as const, label: "Guest register", count: guestRegister.all }]
      : []),
    { value: "rooms", label: "Rooms", count: report.byRoom.length },
  ];

  return (
    <Page
      title="Reports"
      description={range.label}
      primaryAction={
        <div className="hidden items-center gap-2 md:flex">
          <RangePicker preset={range.preset} from={range.from} to={range.to} />
          <ExportMenu from={range.from} to={range.to} canSeeGuests={canSeeGuests} />
        </div>
      }
      mobileActions={
        <ExportMenu from={range.from} to={range.to} canSeeGuests={canSeeGuests} mobile />
      }
      mobileSubtitle={range.label}
      toolbar={
        <div className="md:hidden">
          <RangePicker preset={range.preset} from={range.from} to={range.to} />
        </div>
      }
    >
      <div
        className="max-w-full min-w-0 space-y-4 overflow-x-hidden md:space-y-5"
        data-testid="reports-page"
      >
        {report.clippedToToday ? (
          <p className="text-muted-foreground text-sm" data-testid="clipped-note">
            Showing up to today — future dates in this range are hidden.
          </p>
        ) : null}

        {empty ? (
          <EmptyState icon={ChartBar} title="No occupancy in this period" />
        ) : (
          <ReportKpis totals={report.totals} previous={previous} tonight={tonight} />
        )}

        <section className="bg-card min-w-0 overflow-hidden rounded-xl border">
          <div
            role="tablist"
            aria-label="Report details"
            className="flex gap-6 border-b px-4 md:px-5"
          >
            {tabs.map((item) => {
              const active = tab === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  id={`report-tab-${item.value}`}
                  aria-selected={active}
                  aria-controls={`report-panel-${item.value}`}
                  data-testid={`report-tab-${item.value}`}
                  onClick={() => setTab(item.value)}
                  className={cn(
                    "-mb-px inline-flex min-h-12 items-center gap-1.5 border-b-2 text-sm font-medium transition-colors",
                    active
                      ? "border-brand text-foreground"
                      : "text-muted-foreground hover:text-foreground border-transparent",
                  )}
                >
                  {item.label}
                  <span className="text-muted-foreground font-normal tabular-nums">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasRegister && tab === "register" ? (
            <div role="tabpanel" id="report-panel-register" aria-labelledby="report-tab-register">
              <GuestRegisterTable
                items={guestRegister.items}
                total={guestRegister.total}
                page={guestRegister.page}
                pageSize={guestRegister.pageSize}
                q={guestRegister.q}
                status={guestRegister.status}
                timezone={timezone}
                preset={range.preset}
                from={range.from}
                to={range.to}
              />
            </div>
          ) : (
            <div role="tabpanel" id="report-panel-rooms" aria-labelledby="report-tab-rooms">
              <RoomUtilisationTable rooms={report.byRoom} days={report.totals.days} />
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
