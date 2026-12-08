import { Schema, model, models, type Model } from "mongoose";
import { ROLES, type Role } from "@/lib/types";

export interface UserDoc {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      minlength: [1, "Name must be between 1 and 80 characters"],
      maxlength: [80, "Name must be between 1 and 80 characters"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
    },
    role: {
      type: String,
      enum: ROLES,
      required: [true, "Role is required"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete (ret as { passwordHash?: string }).passwordHash;
    return ret;
  },
});

export const User =
  (models.User as Model<UserDoc> | undefined) || model<UserDoc>("User", userSchema);
