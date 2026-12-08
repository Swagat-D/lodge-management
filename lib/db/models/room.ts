import { Schema, model, models, type Model, type Types } from "mongoose";
import { ROOM_TYPES, type RoomType } from "@/lib/types";

export interface RoomDoc {
  number: string;
  floorId: Types.ObjectId;
  type: RoomType;
  capacity: number;
  amenities: string[];
  isUnderMaintenance: boolean;
  maintenanceNote?: string;
  isArchived: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<RoomDoc>(
  {
    number: {
      type: String,
      required: [true, "Room number is required"],
      minlength: [1, "Room number must be between 1 and 10 characters"],
      maxlength: [10, "Room number must be between 1 and 10 characters"],
      unique: true,
      set: (v: string) => v.trim().toUpperCase(),
    },
    floorId: {
      type: Schema.Types.ObjectId,
      ref: "Floor",
      required: [true, "Floor is required"],
      index: true,
    },
    type: {
      type: String,
      enum: ROOM_TYPES,
      required: [true, "Room type is required"],
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be between 1 and 20"],
      max: [20, "Capacity must be between 1 and 20"],
      validate: {
        validator: Number.isInteger,
        message: "Capacity must be an integer",
      },
    },
    amenities: {
      type: [String],
      default: [],
    },
    isUnderMaintenance: {
      type: Boolean,
      default: false,
    },
    maintenanceNote: {
      type: String,
      maxlength: [200, "Maintenance note must be at most 200 characters"],
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      required: [true, "Sort order is required"],
    },
  },
  { timestamps: true },
);

export const Room =
  (models.Room as Model<RoomDoc> | undefined) || model<RoomDoc>("Room", roomSchema);
