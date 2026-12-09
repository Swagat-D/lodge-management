"use client";

import { ClockCounterClockwise } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import type { AuditPageData } from "@/lib/queries/audit";
import { EmptyState } from "@/components/common/empty-state";
import { AuditFilters, buildAuditHref } from "@/components/audit/audit-filters";
import { AuditTable } from "@/components/audit/audit-table";
import { AuditTimeline } from "@/components/audit/audit-timeline";
import { Page } from "@/components/shell/page";
import { StaysPagination } from "@/components/stays/pagination";
import { Button } from "@/components/ui/button";

export function AuditScreen({ data }: { data: AuditPageData }) {
  const pathname = usePathname();
  const router = useRouter();

  function href(overrides: Record<string, string | undefined>) {
    return buildAuditHref(pathname, data.query, overrides);
  }

  const hasMore = data.page * data.pageSize < data.total;

  return (
    <Page
      title="Audit log"
      description="Who changed what, and when."
      back={{ href: "/more" }}
      toolbar={<AuditFilters query={data.query} actors={data.actors} />}
    >
      <div className="space-y-4" data-testid="audit-page">
        {data.items.length === 0 ? (
          <EmptyState icon={ClockCounterClockwise} title="No activity for these filters" />
        ) : (
          <>
            <div className="hidden md:block">
              <AuditTable items={data.items} timezone={data.timezone} />
            </div>
            <div className="md:hidden">
              <AuditTimeline items={data.items} timezone={data.timezone} />
            </div>
            <div className="hidden md:block">
              <StaysPagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                buildHref={href}
              />
            </div>
            {hasMore ? (
              <div className="md:hidden">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  data-testid="audit-load-more"
                  onClick={() =>
                    router.push(
                      href({
                        page: "1",
                        pageSize: String(Math.min(100, data.pageSize + 50)),
                      }),
                    )
                  }
                >
                  Load more
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Page>
  );
}
