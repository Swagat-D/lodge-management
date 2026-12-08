import { Schema, model, models, type Model, type Types } from "mongoose";

const AUDIT_ACTIONS = [
  "LOGIN",
  "LOGOUT",
  "USER_CREATE",
  "USER_UPDATE",
  "USER_DEACTIVATE",
  "USER_PASSWORD_RESET",
  "FLOOR_CREATE",
  "FLOOR_UPDATE",
  "FLOOR_ARCHIVE",
  "ROOM_CREATE",
  "ROOM_UPDATE",
  "ROOM_ARCHIVE",
  "ROOM_BULK_CREATE",
  "ROOM_MAINTENANCE",
  "STAY_CHECK_IN",
  "STAY_UPDATE",
  "STAY_GUEST_ADD",
  "STAY_GUEST_REMOVE",
  "STAY_EXTEND",
  "STAY_MOVE",
  "STAY_CHECK_OUT",
  "STAY_CANCEL",
  "SHARE_CREATE",
  "SHARE_REVOKE",
  "SETTINGS_UPDATE",
  "EXPORT_GUESTS",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

const AUDIT_ENTITIES = [
  "user",
  "floor",
  "room",
  "stay",
  "shareLink",
  "settings",
  "session",
] as const;

export type AuditEntity = (typeof AUDIT_ENTITIES)[number];

export interface AuditLogDoc {
  actorId?: Types.ObjectId;
  action: AuditAction;
  entity: AuditEntity;
  entityId?: string;
  summary: string;
  meta?: unknown;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogDoc>(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: [true, "Action is required"],
    },
    entity: {
      type: String,
      enum: AUDIT_ENTITIES,
      required: [true, "Entity is required"],
    },
    entityId: {
      type: String,
    },
    summary: {
      type: String,
      required: [true, "Summary is required"],
    },
    meta: {
      type: Schema.Types.Mixed,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog =
  (models.AuditLog as Model<AuditLogDoc> | undefined) ||
  model<AuditLogDoc>("AuditLog", auditLogSchema);
