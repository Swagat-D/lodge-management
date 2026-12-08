"use client";

import { Funnel, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { FloorOption } from "@/lib/dto/stays";
import type { StaySearchInput } from "@/lib/validation/stays";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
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
import { cn } from "@/lib/utils";

type StaysFiltersProps = {
  query: StaySearchInput;
  floors: FloorOption[];
  activeCount: number;
  pastCount: number;
  mobileSearchOpen?: boolean;
  onMobileSearchOpenChange?: (open: boolean) => void;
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

  const q = overrides.q !== undefined ? overrides.q : current.q;
  if (q?.trim()) params.set("q", q.trim());

  const floorId = overrides.floorId !== undefined ? overrides.floorId : current.floorId;
  if (floorId) params.set("floorId", floorId);

  const from =
    overrides.from !== undefined
      ? overrides.from
      : current.from
        ? toDateInput(current.from)
        : undefined;
  if (from) params.set("from", from);

  const to =
    overrides.to !== undefined ? overrides.to : current.to ? toDateInput(current.to) : undefined;
  if (to) params.set("to", to);

  const page = overrides.page ?? String(current.page);
  if (page && page !== "1") params.set("page", page);

  const pageSize = overrides.pageSize ?? String(current.pageSize);
  if (pageSize && pageSize !== "25") params.set("pageSize", pageSize);

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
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

function StaysFiltersInner({
  query,
  floors,
  activeCount,
  pastCount,
  mobileSearchOpen = false,
  onMobileSearchOpenChange,
}: StaysFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState(query.q ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [from, setFrom] = useState(toDateInput(query.from));
  const [to, setTo] = useState(toDateInput(query.to));
  const [floorId, setFloorId] = useState(query.floorId ?? "all");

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

  return (
    <div className="space-y-3">
      <div className="flex gap-2" data-testid="stays-tabs">
        {(
          [
            { id: "active", label: "Active", count: activeCount },
            { id: "past", label: "Past", count: pastCount },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`stays-tab-${tab.id}`}
            className={cn(
              "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium md:flex-none",
              query.tab === tab.id
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-background text-foreground",
            )}
            onClick={() =>
              push({
                tab: tab.id,
                page: "1",
                ...(tab.id === "active" ? { from: undefined, to: undefined } : {}),
              })
            }
          >
            {tab.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                query.tab === tab.id ? "bg-background/20" : "bg-muted",
              )}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {mobileSearchOpen ? (
        <div className="flex items-center gap-2 md:hidden">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search guests or rooms"
            className="h-11 flex-1 text-base"
            data-testid="stays-search"
            autoFocus
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-11"
            aria-label="Close search"
            onClick={() => onMobileSearchOpenChange?.(false)}
          >
            <X className="size-5" />
          </Button>
        </div>
      ) : null}

      <div className="hidden flex-wrap items-end gap-3 md:flex">
        <div className="relative min-w-[16rem] flex-1">
          <MagnifyingGlass className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone, ID or room"
            className="h-11 pl-9"
            data-testid="stays-search"
          />
        </div>
        <div className="w-44 space-y-1">
          <Label htmlFor="stays-floor">Floor</Label>
          <Select
            value={query.floorId ?? "all"}
            onValueChange={(value) =>
              push({ floorId: !value || value === "all" ? undefined : value, page: "1" })
            }
          >
            <SelectTrigger
              id="stays-floor"
              className="h-11 w-full"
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
          <>
            <div className="space-y-1">
              <Label htmlFor="stays-from">From</Label>
              <Input
                id="stays-from"
                type="date"
                className="h-11"
                data-testid="stays-from"
                value={toDateInput(query.from)}
                onChange={(event) => push({ from: event.target.value || undefined, page: "1" })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stays-to">To</Label>
              <Input
                id="stays-to"
                type="date"
                className="h-11"
                data-testid="stays-to"
                value={toDateInput(query.to)}
                onChange={(event) => push({ to: event.target.value || undefined, page: "1" })}
              />
            </div>
          </>
        ) : null}
      </div>

      <div className="flex gap-2 md:hidden">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 flex-1"
          data-testid="stays-filters-chip"
          onClick={() => setFiltersOpen(true)}
        >
          <Funnel className="size-4" />
          Filters
          {activeFilterCount > 0 ? (
            <span className="bg-foreground text-background rounded-full px-1.5 text-xs">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
      </div>

      <ResponsiveDialog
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
      </ResponsiveDialog>
    </div>
  );
}
