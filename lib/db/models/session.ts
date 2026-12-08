import { Schema, model, models, type Model, type Types } from "mongoose";

export interface SessionDoc {
  tokenHash: string;
  userId: Types.ObjectId;
  expiresAt: Date;
  userAgent?: string;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<SessionDoc>(
  {
    tokenHash: {
      type: String,
      required: [true, "Token hash is required"],
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
    expiresAt: {
      type: Date,
      required: [true, "Expiry is required"],
    },
    userAgent: {
      type: String,
    },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session =
  (models.Session as Model<SessionDoc> | undefined) || model<SessionDoc>("Session", sessionSchema);
