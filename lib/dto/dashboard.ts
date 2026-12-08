import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";

export type DashboardKpis = {
  totalRooms: number;
  available: number;
  occupied: number;
  dueOut: number;
  maintenance: number;
  occupancyPct: number;
  guestsInHouse: number;
};

export type DashboardFloor<R> = {
  id: string;
  name: string;
  level: number;
  rooms: R[];
};

export type DashboardData =
  | {
      mode: "full";
      generatedAt: string;
      timezone: string;
      lodgeName: string;
      kpis: DashboardKpis;
      floors: DashboardFloor<AdminRoomView>[];
    }
  | {
      mode: "restricted";
      generatedAt: string;
      timezone: string;
      lodgeName: string;
      kpis: DashboardKpis;
      floors: DashboardFloor<RestrictedRoomView>[];
    };
