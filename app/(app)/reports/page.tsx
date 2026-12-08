import Link from "next/link";
import { Suspense } from "react";
import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder heights for the ghost occupancy chart (decorative only). */
const GHOST_BARS = [42, 58, 51, 66, 72, 61, 78, 84, 70, 63, 74, 88];

async function ReportsContent() {
  const user = await requirePagePermission("report:read");
  const canSeeStays = can(user.role, "guest:read");

  return (
    <Page title="Reports" description="Occupancy and stay history over time." largeTitle>
      <div className="bg-card relative max-w-3xl overflow-hidden rounded-xl border">
        <div aria-hidden className="border-b px-5 pt-14 pb-4">
          <div className="flex h-36 items-end gap-1.5 sm:gap-2">
            {GHOST_BARS.map((height, index) => (
              <span
                key={index}
                className="hatch bg-paper flex-1 rounded-t-sm border border-b-0 border-dashed"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <span className="stamp animate-stamp absolute top-5 right-5 text-xs">Coming soon</span>
        </div>
        <div className="space-y-3 px-5 py-5">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Reports are on the way
          </h2>
          <ul className="text-muted-foreground space-y-1.5 text-sm">
            <li>Occupancy by month, year or a custom range</li>
            <li>Charts of rooms sold and guests in-house</li>
            <li>Excel and CSV export</li>
          </ul>
          {canSeeStays ? (
            <div className="pt-2">
              <Link
                href="/stays?tab=past"
                className={cn(buttonVariants({ variant: "outline" }), "min-h-11 md:min-h-9")}
              >
                Browse past stays meanwhile
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </Page>
  );
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-4 h-64 w-full max-w-3xl" />
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
