"use client";

import { MagnifyingGlass, SlidersHorizontal, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { FloorOption } from "@/lib/dto/stays";
import type { StaySearchInput } from "@/lib/validation/stays";
import { ResponsiveOverlay } from "@/components/shell/responsive-overlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { headerChip } from "@/components/shell/header-chip";
import { segmentItem, segmentTrack } from "@/components/shell/segmented";
import { cn } from "@/lib/utils";

type StaysFiltersProps = {
  query: StaySearchInput;
  floors: FloorOption[];
  activeCount: number;
  pastCount: number;
};

function toDateInput(value: Date | undefined): string {
  if (!value) return "";
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, "0");
  const d = String(value.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildStaysHref(
  pathname: string,
  current: StaySearchInput,
  overrides: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  const tab = overrides.tab ?? current.tab;
  if (tab && tab !== "active") params.set("tab", tab);

  // A key present in `overrides` wins even when undefined: that is how a filter is removed.
  const has = (key: string) => Object.prototype.hasOwnProperty.call(overrides, key);

  const q = has("q") ? overrides.q : current.q;
  if (q?.trim()) params.set("q", q.trim());

  const floorId = has("floorId") ? overrides.floorId : current.floorId;
  if (floorId) params.set("floorId", floorId);

  const from = has("from") ? overrides.from : current.from ? toDateInput(current.from) : undefined;
  if (from) params.set("from", from);

  const to = has("to") ? overrides.to : current.to ? toDateInput(current.to) : undefined;
  if (to) params.set("to", to);

  const page = overrides.page ?? String(current.page);
  if (page && page !== "1") params.set("page", page);

  const pageSize = overrides.pageSize ?? String(current.pageSize);
  if (pageSize && pageSize !== "25") params.set("pageSize", pageSize);

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Debounced search that writes `q` into the URL; shared by the desktop toolbar and the phone header. */
function useStaysSearch(query: StaySearchInput) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState(query.q ?? "");

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = search.trim();
      const current = (query.q ?? "").trim();
      if (next === current) return;
      startTransition(() => {
        router.push(buildStaysHref(pathname, query, { q: next || undefined, page: "1" }));
      });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [search, query, pathname, router]);

  return [search, setSearch] as const;
}

/** Phone search row that sits under the app header, like Home's. */
export function StaysSearchField({ query }: { query: StaySearchInput }) {
  return <StaysSearchFieldInner key={query.q ?? ""} query={query} />;
}

function StaysSearchFieldInner({ query }: { query: StaySearchInput }) {
  const [search, setSearch] = useStaysSearch(query);
  return (
    <label className="border-border bg-card focus-within:ring-ring/50 flex h-11 w-full items-center gap-2.5 rounded-xl border px-3.5 focus-within:ring-3">
      <MagnifyingGlass className="text-muted-foreground size-[1.125rem] shrink-0" aria-hidden />
      <span className="sr-only">Search stays</span>
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search name, phone or room"
        className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-base outline-none"
        data-testid="stays-search"
      />
    </label>
  );
}

export function StaysFilters(props: StaysFiltersProps) {
  const key = [
    props.query.q ?? "",
    props.query.floorId ?? "",
    props.query.from?.toISOString() ?? "",
    props.query.to?.toISOString() ?? "",
    props.query.tab,
  ].join("|");
  return <StaysFiltersInner key={key} {...props} />;
}

function StaysFiltersInner({ query, floors, activeCount, pastCount }: StaysFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useStaysSearch(query);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [from, setFrom] = useState(toDateInput(query.from));
  const [to, setTo] = useState(toDateInput(query.to));
  const [floorId, setFloorId] = useState(query.floorId ?? "all");

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (query.floorId) count += 1;
    if (query.from || query.to) count += 1;
    return count;
  }, [query.floorId, query.from, query.to]);

  function push(overrides: Record<string, string | undefined>) {
    startTransition(() => {
      router.push(buildStaysHref(pathname, query, overrides));
    });
  }

  function applySheetFilters() {
    push({
      floorId: floorId === "all" ? undefined : floorId || undefined,
      from: from || undefined,
      to: to || undefined,
      page: "1",
    });
    setFiltersOpen(false);
  }

  function clearSheetFilters() {
    setFloorId("all");
    setFrom("");
    setTo("");
    push({ floorId: undefined, from: undefined, to: undefined, page: "1" });
    setFiltersOpen(false);
  }

  const tabs = (
    <div
      className={cn(segmentTrack, "flex min-w-0 flex-1 md:inline-flex md:flex-none")}
      data-testid="stays-tabs"
    >
      {(
        [
          { id: "active", label: "In-house", count: activeCount },
          { id: "past", label: "Past", count: pastCount },
        ] as const
      ).map((tab) => (
        <button
          key={tab.id}
          type="button"
          data-testid={`stays-tab-${tab.id}`}
          aria-pressed={query.tab === tab.id}
          className={segmentItem(query.tab === tab.id, "flex-1 md:flex-none")}
          onClick={() =>
            push({
              tab: tab.id,
              page: "1",
              ...(tab.id === "active" ? { from: undefined, to: undefined } : {}),
            })
          }
        >
          {tab.label}
          <span className="text-xs font-medium tabular-nums">{tab.count}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <div className="flex items-center gap-2">
        {tabs}
        <div className="hidden md:contents">
          <div className="relative min-w-[14rem] flex-1">
            <MagnifyingGlass className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, phone, ID or room"
              aria-label="Search stays"
              className="bg-card h-10 rounded-xl pl-9"
              data-testid="stays-search"
            />
          </div>
          <div className="w-44">
            <Label htmlFor="stays-floor" className="sr-only">
              Floor
            </Label>
            <Select
              value={query.floorId ?? "all"}
              onValueChange={(value) =>
                push({ floorId: !value || value === "all" ? undefined : value, page: "1" })
              }
            >
              <SelectTrigger
                id="stays-floor"
                className="bg-card h-10 w-full rounded-xl"
                data-testid="stays-floor"
                aria-label="Filter by floor"
              >
                <SelectValue placeholder="All floors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All floors</SelectItem>
                {floors.map((floor) => (
                  <SelectItem key={floor.id} value={floor.id}>
                    {floor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {query.tab === "past" ? (
            <div className="border-border bg-card flex h-10 items-center gap-1 rounded-xl border px-2">
              <Label htmlFor="stays-from" className="text-muted-foreground pl-1 text-xs">
                From
              </Label>
              <Input
                id="stays-from"
                type="date"
                className="h-8 w-36 border-0 shadow-none"
                data-testid="stays-from"
                value={toDateInput(query.from)}
                onChange={(event) => push({ from: event.target.value || undefined, page: "1" })}
              />
              <Label htmlFor="stays-to" className="text-muted-foreground text-xs">
                To
              </Label>
              <Input
                id="stays-to"
                type="date"
                className="h-8 w-36 border-0 shadow-none"
                data-testid="stays-to"
                value={toDateInput(query.to)}
                onChange={(event) => push({ to: event.target.value || undefined, page: "1" })}
              />
              {query.from || query.to ? (
                <button
                  type="button"
                  aria-label="Clear dates"
                  data-testid="stays-clear-dates"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-7 place-items-center rounded-full"
                  onClick={() => push({ from: undefined, to: undefined, page: "1" })}
                >
                  <X className="size-3.5" weight="bold" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          className={cn(headerChip("relative rounded-xl md:hidden"))}
          aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} on` : "Filters"}
          data-testid="stays-filters-chip"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal className="size-5" />
          {activeFilterCount > 0 ? (
            <span className="bg-brand absolute -top-1 -right-1 grid size-5 place-items-center rounded-full text-[11px] font-semibold text-white tabular-nums">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      </div>

      <ResponsiveOverlay
        width="md"
        height="fit"
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filters"
        footer={
          <div className="flex w-full gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1"
              onClick={clearSheetFilters}
            >
              Clear
            </Button>
            <Button type="button" className="min-h-11 flex-[2]" onClick={applySheetFilters}>
              Apply
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Floor</Label>
            <Select value={floorId} onValueChange={(value) => setFloorId(value ?? "all")}>
              <SelectTrigger className="h-11 w-full text-base">
                <SelectValue placeholder="All floors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All floors</SelectItem>
                {floors.map((floor) => (
                  <SelectItem key={floor.id} value={floor.id}>
                    {floor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {query.tab === "past" ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="mobile-from">From</Label>
                <Input
                  id="mobile-from"
                  type="date"
                  className="h-11 text-base"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="mobile-to">To</Label>
                <Input
                  id="mobile-to"
                  type="date"
                  className="h-11 text-base"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </div>
            </div>
          ) : null}
        </div>
      </ResponsiveOverlay>
    </div>
  );
}
