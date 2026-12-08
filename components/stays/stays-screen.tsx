"use client";

import { Bed, MagnifyingGlass } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { FloorOption, StayListItem } from "@/lib/dto/stays";
import type { StaySearchInput } from "@/lib/validation/stays";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { StaysPagination } from "@/components/stays/pagination";
import { StaysFilters, buildStaysHref } from "@/components/stays/stays-filters";
import { StaysTable } from "@/components/stays/stays-table";
import { Button } from "@/components/ui/button";

export type StaysScreenData = {
  items: StayListItem[];
  total: number;
  page: number;
  pageSize: number;
  activeCount: number;
  pastCount: number;
  timezone: string;
  floors: FloorOption[];
  query: StaySearchInput;
};

export function StaysScreen({ data }: { data: StaysScreenData }) {
  const pathname = usePathname();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  function href(overrides: Record<string, string | undefined>) {
    return buildStaysHref(pathname, data.query, overrides);
  }

  return (
    <Page
      title="Stays"
      description="Everyone currently in-house and past stays."
      largeTitle
      mobileActions={
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-11"
          aria-label="Search stays"
          data-testid="stays-search-toggle"
          onClick={() => setMobileSearchOpen((value) => !value)}
        >
          <MagnifyingGlass className="size-5" />
        </Button>
      }
      toolbar={
        <StaysFilters
          query={data.query}
          floors={data.floors}
          activeCount={data.activeCount}
          pastCount={data.pastCount}
          mobileSearchOpen={mobileSearchOpen}
          onMobileSearchOpenChange={setMobileSearchOpen}
        />
      }
    >
      <div className="space-y-4" data-testid="stays-page">
        {data.items.length === 0 ? (
          <EmptyState
            icon={Bed}
            title={
              data.query.tab === "active"
                ? "No guests in-house right now"
                : "No past stays match your filters"
            }
          />
        ) : (
          <>
            <StaysTable items={data.items} timezone={data.timezone} tab={data.query.tab} />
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
      </div>
    </Page>
  );
}
