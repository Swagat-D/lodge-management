import { defineModel } from "@/lib/db/define-model";
import { Schema } from "mongoose";

export interface FloorDoc {
  name: string;
  level: number;
  sortOrder: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const floorSchema = new Schema<FloorDoc>(
  {
    name: {
      type: String,
      required: [true, "Floor name is required"],
      minlength: [1, "Floor name must be between 1 and 40 characters"],
      maxlength: [40, "Floor name must be between 1 and 40 characters"],
      trim: true,
    },
    level: {
      type: Number,
      required: [true, "Floor level is required"],
      min: [-5, "Floor level must be between -5 and 200"],
      max: [200, "Floor level must be between -5 and 200"],
      validate: {
        validator: Number.isInteger,
        message: "Floor level must be an integer",
      },
      unique: true,
    },
    sortOrder: {
      type: Number,
      required: [true, "Sort order is required"],
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export const Floor = defineModel<FloorDoc>("Floor", floorSchema);
