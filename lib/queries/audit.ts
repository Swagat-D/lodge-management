import "server-only";

import { TZDate } from "@date-fns/tz";
import { endOfDay, startOfDay, subDays } from "date-fns";
import { requirePagePermission } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user";
import { toId } from "@/lib/db/serialize";
import type { AuditActorOption, AuditView } from "@/lib/dto/audit";
import { listAudit } from "@/lib/services/audit";
import { getSettings } from "@/lib/services/settings";
import { actionsForCategory, AUDIT_LABELS, type AuditCategory } from "@/lib/utils/audit-labels";
import { parseAuditSearchParams, type AuditSearchInput } from "@/lib/validation/audit";

export type AuditPageData = {
  items: AuditView[];
  total: number;
  page: number;
  pageSize: number;
  timezone: string;
  actors: AuditActorOption[];
  query: AuditSearchInput;
};

function rangeBounds(query: AuditSearchInput, timezone: string): { from?: Date; to?: Date } {
  const now = new TZDate(new Date(), timezone);
  if (query.range === "today") {
    return { from: startOfDay(now), to: endOfDay(now) };
  }
  if (query.range === "last-7") {
    return { from: startOfDay(subDays(now, 6)), to: endOfDay(now) };
  }
  if (query.range === "last-30") {
    return { from: startOfDay(subDays(now, 29)), to: endOfDay(now) };
  }
  return {
    from: query.from ? startOfDay(new TZDate(query.from, timezone)) : undefined,
    to: query.to ? endOfDay(new TZDate(query.to, timezone)) : undefined,
  };
}

export async function getAuditPage(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<AuditPageData> {
  await requirePagePermission("audit:read");
  const query = parseAuditSearchParams(searchParams);
  const settings = await getSettings();
  const { from, to } = rangeBounds(query, settings.timezone);

  const category = query.category;
  const actions = category === "all" ? undefined : actionsForCategory(category as AuditCategory);

  const result = await listAudit({
    page: query.page,
    pageSize: query.pageSize,
    actions,
    actorId: query.actorId,
    from,
    to,
  });

  await connectDB();
  const actorIds = [
    ...new Set(result.items.map((item) => item.actorId).filter((id): id is string => Boolean(id))),
  ];
  const users =
    actorIds.length > 0
      ? await User.find({ _id: { $in: actorIds } })
          .select({ name: 1 })
          .lean()
      : [];
  const nameById = new Map(users.map((user) => [toId(user._id), user.name as string]));

  const allActors = await User.find({ isActive: true })
    .select({ name: 1 })
    .sort({ name: 1 })
    .lean();

  const items: AuditView[] = result.items.map((row) => {
    const meta = AUDIT_LABELS[row.action];
    return {
      id: row.id,
      at: row.createdAt,
      actorName: row.actorId ? (nameById.get(row.actorId) ?? "Unknown") : "System",
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      summary: row.summary,
      category: meta.category,
      label: meta.label,
    };
  });

  return {
    items,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    timezone: settings.timezone,
    actors: allActors.map((user) => ({
      id: toId(user._id),
      name: user.name as string,
    })),
    query,
  };
}
