import { defineModel } from "@/lib/db/define-model";
import { Schema, type Types } from "mongoose";

export interface ShareLinkDoc {
  tokenHash: string;
  /** The link's token, kept so admins can copy the link or QR again. Never selected by default. */
  token?: string;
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
    token: {
      type: String,
      select: false,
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

export const ShareLink = defineModel<ShareLinkDoc>("ShareLink", shareLinkSchema);
