import type { RoomType } from "@/lib/types";

export const CAPACITY_BY_TYPE: Record<RoomType, number> = {
  SINGLE: 1,
  DOUBLE: 2,
  TRIPLE: 3,
  FAMILY: 4,
  DORM: 6,
  SUITE: 2,
};

export function roomTypeLabel(type: RoomType): string {
  switch (type) {
    case "SINGLE":
      return "Single";
    case "DOUBLE":
      return "Double";
    case "TRIPLE":
      return "Triple";
    case "FAMILY":
      return "Family";
    case "DORM":
      return "Dorm";
    case "SUITE":
      return "Suite";
  }
}

export function parseAmenities(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((part) => part.slice(0, 30));
}

export function formatAmenitiesInput(amenities: string[]): string {
  return amenities.join(", ");
}

export function roomStatusLabel(room: {
  isUnderMaintenance: boolean;
  hasActiveStay: boolean;
}): "Available" | "Maintenance" | "Occupied" {
  if (room.isUnderMaintenance) return "Maintenance";
  if (room.hasActiveStay) return "Occupied";
  return "Available";
}

export function capacityLabel(capacity: number): string {
  return `Sleeps ${capacity}`;
}
