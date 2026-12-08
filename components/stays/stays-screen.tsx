"use client";

import { Bed } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import type { StaysPageData } from "@/lib/queries/stays";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { StaysPagination } from "@/components/stays/pagination";
import { StaysFilters, StaysSearchField, buildStaysHref } from "@/components/stays/stays-filters";
import { StaysSummary } from "@/components/stays/stays-summary";
import { StaysTable } from "@/components/stays/stays-table";

export type StaysScreenData = StaysPageData;

export function StaysScreen({ data }: { data: StaysScreenData }) {
  const pathname = usePathname();
  const tab = data.query.tab;

  function href(overrides: Record<string, string | undefined>) {
    return buildStaysHref(pathname, data.query, overrides);
  }

  return (
    <Page
      title="Stays"
      description="Who is in the building, and everyone who has stayed."
      mobileBelow={<StaysSearchField query={data.query} />}
      toolbar={
        <div className="space-y-3 md:space-y-4">
          <div className={tab === "past" ? "hidden md:block" : undefined}>
            <StaysSummary
              tab={tab}
              summary={data.summary}
              checkoutTime={data.checkoutTime}
              timezone={data.timezone}
            />
          </div>
          <StaysFilters
            query={data.query}
            floors={data.floors}
            activeCount={data.activeCount}
            pastCount={data.pastCount}
          />
        </div>
      }
    >
      <div className="space-y-4" data-testid="stays-page">
        {data.items.length === 0 ? (
          <EmptyState
            icon={Bed}
            title={
              tab === "active" ? "No guests in-house right now" : "No past stays match your filters"
            }
          />
        ) : (
          <>
            <StaysTable
              items={data.items}
              timezone={data.timezone}
              tab={tab}
              nowIso={data.generatedAt}
              canCheckOut={data.canCheckOut}
            />
            {tab === "active" && data.total <= data.pageSize ? (
              <p className="text-muted-foreground hidden text-sm md:block">
                {data.total} {data.total === 1 ? "stay" : "stays"} in-house
              </p>
            ) : (
              <>
                <div className="hidden md:block">
                  <StaysPagination
                    page={data.page}
                    pageSize={data.pageSize}
                    total={data.total}
                    buildHref={href}
                  />
                </div>
                <div className="md:hidden">
                  <StaysPagination
                    page={data.page}
                    pageSize={data.pageSize}
                    total={data.total}
                    buildHref={href}
                    loadMore
                  />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
