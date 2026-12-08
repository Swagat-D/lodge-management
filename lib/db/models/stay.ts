import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  GENDERS,
  ID_TYPES,
  STAY_STATUSES,
  type Gender,
  type IdType,
  type StayStatus,
} from "@/lib/types";

export interface GuestSubdoc {
  _id: Types.ObjectId;
  fullName: string;
  phone: string;
  email?: string;
  gender?: Gender;
  age?: number;
  idType: IdType;
  idNumber: string;
  address?: string;
  nationality?: string;
  isPrimary: boolean;
}

export interface StayDoc {
  roomId: Types.ObjectId;
  status: StayStatus;
  checkInAt: Date;
  expectedCheckOutAt: Date;
  checkOutAt?: Date;
  guests: GuestSubdoc[];
  purpose?: string;
  notes?: string;
  createdBy: Types.ObjectId;
  checkedOutBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const guestSchema = new Schema<GuestSubdoc>(
  {
    fullName: {
      type: String,
      required: [true, "Guest full name is required"],
      minlength: [1, "Guest full name must be between 1 and 100 characters"],
      maxlength: [100, "Guest full name must be between 1 and 100 characters"],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Guest phone is required"],
      validate: {
        validator: (v: string) => /^\+?\d{7,15}$/.test(v),
        message: "Phone must be 7–15 digits and may start with +",
      },
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    gender: {
      type: String,
      enum: GENDERS,
    },
    age: {
      type: Number,
      min: [0, "Age must be between 0 and 120"],
      max: [120, "Age must be between 0 and 120"],
      validate: {
        validator: (v: number | undefined) => v === undefined || Number.isInteger(v),
        message: "Age must be an integer",
      },
    },
    idType: {
      type: String,
      enum: ID_TYPES,
      required: [true, "ID type is required"],
    },
    idNumber: {
      type: String,
      required: [true, "ID number is required"],
      minlength: [1, "ID number must be between 1 and 40 characters"],
      maxlength: [40, "ID number must be between 1 and 40 characters"],
      trim: true,
    },
    address: {
      type: String,
      maxlength: [300, "Address must be at most 300 characters"],
    },
    nationality: {
      type: String,
      default: "Indian",
    },
    isPrimary: {
      type: Boolean,
      required: [true, "Primary guest flag is required"],
    },
  },
  { _id: true },
);

const staySchema = new Schema<StayDoc>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: "Room",
      required: [true, "Room is required"],
    },
    status: {
      type: String,
      enum: STAY_STATUSES,
      default: "ACTIVE",
    },
    checkInAt: {
      type: Date,
      required: [true, "Check-in time is required"],
    },
    expectedCheckOutAt: {
      type: Date,
      required: [true, "Expected check-out time is required"],
    },
    checkOutAt: {
      type: Date,
    },
    guests: {
      type: [guestSchema],
      required: [true, "At least one guest is required"],
      validate: [
        {
          validator: (guests: GuestSubdoc[]) => Array.isArray(guests) && guests.length >= 1,
          message: "At least one guest is required",
        },
        {
          validator: (guests: GuestSubdoc[]) => guests.filter((g) => g.isPrimary).length === 1,
          message: "Exactly one primary guest is required",
        },
      ],
    },
    purpose: {
      type: String,
      maxlength: [200, "Purpose must be at most 200 characters"],
    },
    notes: {
      type: String,
      maxlength: [1000, "Notes must be at most 1000 characters"],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    checkedOutBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

staySchema.path("expectedCheckOutAt").validate({
  validator: function (this: StayDoc, value: Date) {
    return value > this.checkInAt;
  },
  message: "Expected check-out must be after check-in",
});

staySchema.index(
  { roomId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "ACTIVE" },
    name: "one_active_stay_per_room",
  },
);
staySchema.index({ checkInAt: 1 });
staySchema.index({ checkOutAt: 1 });
staySchema.index({ status: 1 });
staySchema.index({ "guests.fullName": "text", "guests.phone": "text" });

export const Stay =
  (models.Stay as Model<StayDoc> | undefined) || model<StayDoc>("Stay", staySchema);
