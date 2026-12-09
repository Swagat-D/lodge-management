import { connectDB } from "@/lib/db/connect";
import { AuditLog, type AuditAction, type AuditEntity } from "@/lib/db/models/audit-log";
import { toId, toIso } from "@/lib/db/serialize";

export type LogAuditInput = {
  actorId?: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId?: string;
  summary: string;
  meta?: unknown;
};

export async function logAudit(input: LogAuditInput): Promise<void> {
  await connectDB();
  await AuditLog.create({
    actorId: input.actorId,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    summary: input.summary,
    meta: input.meta,
  });
}

export type ListAuditInput = {
  page: number;
  pageSize: number;
  action?: AuditAction;
  /** Filter by any of these actions (category chips). Ignored when `action` is set. */
  actions?: AuditAction[];
  actorId?: string;
  from?: Date;
  to?: Date;
};

export async function listAudit(input: ListAuditInput) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (input.action) {
    filter.action = input.action;
  } else if (input.actions && input.actions.length > 0) {
    filter.action = { $in: input.actions };
  }
  if (input.actorId) filter.actorId = input.actorId;
  if (input.from || input.to) {
    filter.createdAt = {
      ...(input.from ? { $gte: input.from } : {}),
      ...(input.to ? { $lte: input.to } : {}),
    };
  }

  const skip = (input.page - 1) * input.pageSize;
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.pageSize).lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    total,
    page: input.page,
    pageSize: input.pageSize,
    items: items.map((row) => ({
      id: toId(row._id),
      actorId: row.actorId ? toId(row.actorId) : null,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId ?? null,
      summary: row.summary,
      meta: row.meta ?? null,
      createdAt: toIso(row.createdAt)!,
    })),
  };
}
