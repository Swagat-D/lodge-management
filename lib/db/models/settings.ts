import { defineModel } from "@/lib/db/define-model";
import { Schema } from "mongoose";

export interface SettingsDoc {
  key: string;
  lodgeName: string;
  address?: string;
  phone?: string;
  timezone: string;
  checkoutTime: string;
  setupDismissedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema<SettingsDoc>(
  {
    key: {
      type: String,
      default: "lodge",
      unique: true,
    },
    lodgeName: {
      type: String,
      default: "My Lodge",
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    checkoutTime: {
      type: String,
      default: "11:00",
    },
    setupDismissedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

export const Settings = defineModel<SettingsDoc>("Settings", settingsSchema);
