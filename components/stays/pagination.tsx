"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StaysPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  buildHref: (overrides: Record<string, string | undefined>) => string;
  loadMore?: boolean;
};

export function StaysPagination({
  page,
  pageSize,
  total,
  buildHref,
  loadMore = false,
}: StaysPaginationProps) {
  const router = useRouter();
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasMore = page * pageSize < total;

  if (loadMore) {
    if (!hasMore) return null;
    const nextSize = Math.min(50, pageSize >= 50 ? 50 : pageSize + 25);
    return (
      <div className="pt-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          data-testid="stays-load-more"
          onClick={() => router.push(buildHref({ page: "1", pageSize: String(nextSize) }))}
        >
          Load more
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      data-testid="stays-pagination"
    >
      <p className="text-muted-foreground text-sm tabular-nums">
        Showing {start}–{end} of {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={String(pageSize)}
          onValueChange={(value) => {
            if (!value) return;
            router.push(buildHref({ pageSize: value, page: "1" }));
          }}
        >
          <SelectTrigger
            className="h-11 w-[7.5rem] md:h-9"
            data-testid="stays-page-size"
            aria-label="Rows per page"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 25, 50].map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size} / page
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-9"
          disabled={page <= 1}
          data-testid="stays-prev"
          onClick={() => router.push(buildHref({ page: String(page - 1) }))}
        >
          Previous
        </Button>
        <span className="text-muted-foreground text-sm tabular-nums">
          {page} / {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-9"
          disabled={page >= totalPages}
          data-testid="stays-next"
          onClick={() => router.push(buildHref({ page: String(page + 1) }))}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
