import type { AuditAction } from "@/lib/db/models/audit-log";
import type { AuditCategory } from "@/lib/utils/audit-labels";

export type AuditView = {
  id: string;
  at: string;
  actorName: string;
  action: AuditAction;
  entity: string;
  entityId: string | null;
  summary: string;
  category: AuditCategory;
  label: string;
};

export type AuditActorOption = {
  id: string;
  name: string;
};
