import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ShareLinkDoc {
  tokenHash: string;
  label: string;
  createdBy: Types.ObjectId;
  expiresAt?: Date;
  revokedAt?: Date;
  lastAccessedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const shareLinkSchema = new Schema<ShareLinkDoc>(
  {
    tokenHash: {
      type: String,
      required: [true, "Token hash is required"],
      unique: true,
    },
    label: {
      type: String,
      required: [true, "Label is required"],
      minlength: [1, "Label must be between 1 and 60 characters"],
      maxlength: [60, "Label must be between 1 and 60 characters"],
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    expiresAt: {
      type: Date,
    },
    revokedAt: {
      type: Date,
    },
    lastAccessedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

export const ShareLink =
  (models.ShareLink as Model<ShareLinkDoc> | undefined) ||
  model<ShareLinkDoc>("ShareLink", shareLinkSchema);
