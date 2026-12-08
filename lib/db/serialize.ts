import { Types } from "mongoose";

export function toId(v: unknown): string {
  if (typeof v === "string") return v;
  if (v instanceof Types.ObjectId) return v.toHexString();
  if (v && typeof v === "object" && "toString" in v) {
    return String((v as { toString: () => string }).toString());
  }
  throw new Error(`Cannot convert value to id: ${String(v)}`);
}

export function toIso(d: Date | string | null | undefined): string | null {
  if (d == null) return null;
  if (typeof d === "string") return new Date(d).toISOString();
  return d.toISOString();
}
