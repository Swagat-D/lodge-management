"use client";

import { usePathname, useRouter } from "next/navigation";
import type { AuditActorOption } from "@/lib/dto/audit";
import type { AuditSearchInput } from "@/lib/validation/audit";
import { AUDIT_CATEGORIES } from "@/lib/utils/audit-labels";
import { segmentItem, segmentTrack } from "@/components/shell/segmented";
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

type AuditFiltersProps = {
  query: AuditSearchInput;
  actors: AuditActorOption[];
};

function toDateInput(value: Date | undefined): string {
  if (!value) return "";
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, "0");
  const d = String(value.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildAuditHref(
  pathname: string,
  current: AuditSearchInput,
  overrides: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  const has = (key: string) => Object.prototype.hasOwnProperty.call(overrides, key);

  const category = has("category") ? overrides.category : current.category;
  if (category && category !== "all") params.set("category", category);

  const actorId = has("actorId") ? overrides.actorId : current.actorId;
  if (actorId) params.set("actorId", actorId);

  const range = has("range") ? overrides.range : current.range;
  if (range && range !== "last-30") params.set("range", range);

  const from = has("from") ? overrides.from : current.from ? toDateInput(current.from) : undefined;
  if (from) params.set("from", from);

  const to = has("to") ? overrides.to : current.to ? toDateInput(current.to) : undefined;
  if (to) params.set("to", to);

  const page = overrides.page ?? String(current.page);
  if (page && page !== "1") params.set("page", page);

  const pageSize = overrides.pageSize ?? String(current.pageSize);
  if (pageSize && pageSize !== "50") params.set("pageSize", pageSize);

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

const RANGE_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "last-7", label: "Last 7 days" },
  { id: "last-30", label: "Last 30 days" },
  { id: "custom", label: "Custom" },
] as const;

export function AuditFilters({ query, actors }: AuditFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();

  function push(overrides: Record<string, string | undefined>) {
    router.push(buildAuditHref(pathname, query, { ...overrides, page: "1" }));
  }

  return (
    <div className="space-y-3" data-testid="audit-filters">
      <div className={cn(segmentTrack, "max-w-full overflow-x-auto")}>
        {AUDIT_CATEGORIES.map((item) => {
          const active = query.category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`audit-category-${item.id}`}
              className={segmentItem(active)}
              onClick={() => push({ category: item.id === "all" ? undefined : item.id })}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="audit-actor">User</Label>
          <Select
            value={query.actorId ?? "all"}
            onValueChange={(value) =>
              push({ actorId: !value || value === "all" ? undefined : value })
            }
          >
            <SelectTrigger id="audit-actor" className="h-11 w-full" data-testid="audit-actor">
              <SelectValue placeholder="All users" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All users</SelectItem>
              {actors.map((actor) => (
                <SelectItem key={actor.id} value={actor.id}>
                  {actor.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="audit-range">Date range</Label>
          <Select
            value={query.range}
            onValueChange={(value) => {
              if (!value) return;
              push({
                range: value,
                from: value === "custom" ? toDateInput(query.from) || undefined : undefined,
                to: value === "custom" ? toDateInput(query.to) || undefined : undefined,
              });
            }}
          >
            <SelectTrigger id="audit-range" className="h-11 w-full" data-testid="audit-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.range === "custom" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="audit-from">From</Label>
            <Input
              id="audit-from"
              type="date"
              className="h-11"
              data-testid="audit-from"
              value={toDateInput(query.from)}
              onChange={(event) => push({ range: "custom", from: event.target.value || undefined })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-to">To</Label>
            <Input
              id="audit-to"
              type="date"
              className="h-11"
              data-testid="audit-to"
              value={toDateInput(query.to)}
              onChange={(event) => push({ range: "custom", to: event.target.value || undefined })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
