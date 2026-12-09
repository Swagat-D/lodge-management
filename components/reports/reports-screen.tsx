"use client";

import { ChartBar } from "@phosphor-icons/react";
import type { ReportsPageData } from "@/lib/queries/reports";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { ExportMenu } from "@/components/reports/export-menu";
import { FloorChart } from "@/components/reports/floor-chart";
import { GuestRegisterTable } from "@/components/reports/guest-register-table";
import { OccupancyChart } from "@/components/reports/occupancy-chart";
import { RangePicker } from "@/components/reports/range-picker";
import { ReportKpis } from "@/components/reports/report-kpis";
import { RoomUtilisationTable } from "@/components/reports/room-utilisation-table";

export function ReportsScreen({ data }: { data: ReportsPageData }) {
  const { report, range, timezone, canSeeGuests, guestRegister } = data;
  const empty =
    report.totals.totalRooms === 0 ||
    (report.totals.roomNights === 0 && report.totals.checkIns === 0);

  return (
    <Page
      title="Reports"
      description={range.label}
      primaryAction={
        <div className="hidden md:block">
          <ExportMenu from={range.from} to={range.to} canSeeGuests={canSeeGuests} />
        </div>
      }
      mobileActions={
        <ExportMenu from={range.from} to={range.to} canSeeGuests={canSeeGuests} mobile />
      }
      mobileSubtitle={range.label}
      toolbar={<RangePicker preset={range.preset} from={range.from} to={range.to} />}
    >
      <div
        className="max-w-full min-w-0 space-y-4 overflow-x-hidden md:space-y-6"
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
          <>
            <ReportKpis totals={report.totals} timezone={timezone} />
            <OccupancyChart days={report.days} totalRooms={report.totals.totalRooms} />
            <div className="grid gap-4 lg:grid-cols-2">
              <FloorChart floors={report.byFloor} />
              <RoomUtilisationTable rooms={report.byRoom} />
            </div>
          </>
        )}

        {canSeeGuests && guestRegister ? (
          <GuestRegisterTable
            items={guestRegister.items}
            total={guestRegister.total}
            page={guestRegister.page}
            pageSize={guestRegister.pageSize}
            timezone={timezone}
            preset={range.preset}
            from={range.from}
            to={range.to}
          />
        ) : null}
      </div>
    </Page>
  );
}
