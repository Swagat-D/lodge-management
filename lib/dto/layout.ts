import type { RoomType } from "@/lib/types";

export type FloorView = {
  id: string;
  name: string;
  level: number;
  sortOrder: number;
  roomCount: number;
  isArchived: boolean;
};

export type RoomAdminRow = {
  id: string;
  number: string;
  floorId: string;
  floorName: string;
  type: RoomType;
  capacity: number;
  amenities: string[];
  isUnderMaintenance: boolean;
  maintenanceNote: string | null;
  isArchived: boolean;
  hasActiveStay: boolean;
};
