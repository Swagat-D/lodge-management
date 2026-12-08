import { describe, expect, it } from "vitest";
import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { filterRooms } from "@/lib/utils/filter-rooms";

function adminRoom(
  overrides: Partial<AdminRoomView> & Pick<AdminRoomView, "id" | "number" | "status">,
): AdminRoomView {
  return {
    floorId: "f1",
    type: "DOUBLE",
    capacity: 2,
    guestCount: 0,
    expectedCheckOutAt: null,
    isUnderMaintenance: false,
    maintenanceNote: null,
    stay: null,
    ...overrides,
  };
}

function restrictedRoom(
  overrides: Partial<RestrictedRoomView> & Pick<RestrictedRoomView, "id" | "number" | "status">,
): RestrictedRoomView {
  return {
    floorId: "f1",
    type: "DOUBLE",
    capacity: 2,
    guestCount: 0,
    expectedCheckOutAt: null,
    isUnderMaintenance: false,
    maintenanceNote: null,
    ...overrides,
  };
}

const fullFloors: DashboardFloor<AdminRoomView>[] = [
  {
    id: "f1",
    name: "First",
    level: 1,
    rooms: [
      adminRoom({ id: "r101", number: "101", status: "OCCUPIED", floorId: "f1", guestCount: 2 }),
      adminRoom({
        id: "r102",
        number: "102",
        status: "AVAILABLE",
        floorId: "f1",
      }),
      adminRoom({
        id: "r103",
        number: "103",
        status: "DUE_OUT",
        floorId: "f1",
        guestCount: 2,
        stay: {
          id: "s1",
          checkInAt: "2026-12-01T00:00:00.000Z",
          expectedCheckOutAt: "2026-12-09T05:30:00.000Z",
          purpose: null,
          notes: null,
          primaryGuestName: "Priya Nair",
          guests: [],
        },
      }),
    ],
  },
  {
    id: "f2",
    name: "Second",
    level: 2,
    rooms: [
      adminRoom({
        id: "r209",
        number: "209",
        status: "OCCUPIED",
        floorId: "f2",
        guestCount: 3,
        stay: {
          id: "s2",
          checkInAt: "2026-12-08T00:00:00.000Z",
          expectedCheckOutAt: "2026-12-13T05:30:00.000Z",
          purpose: null,
          notes: null,
          primaryGuestName: "Vikram Rao",
          guests: [],
        },
      }),
      adminRoom({
        id: "r304",
        number: "304",
        status: "MAINTENANCE",
        floorId: "f2",
        isUnderMaintenance: true,
      }),
    ],
  },
];

describe("filterRooms", () => {
  it("filters by status", () => {
    const result = filterRooms(fullFloors, { status: "OCCUPIED", mode: "full" });
    expect(result.flatMap((f) => f.rooms.map((r) => r.number))).toEqual(["101", "209"]);
  });

  it("filters by floor", () => {
    const result = filterRooms(fullFloors, { floorId: "f2", mode: "full" });
    expect(result).toHaveLength(1);
    expect(result[0]!.id).toBe("f2");
    expect(result[0]!.rooms.map((r) => r.number)).toEqual(["209", "304"]);
  });

  it("matches room number prefix (case-insensitive)", () => {
    const result = filterRooms(fullFloors, { q: "20", mode: "full" });
    expect(result.flatMap((f) => f.rooms.map((r) => r.number))).toEqual(["209"]);
  });

  it("matches guest name substring in full mode only", () => {
    const full = filterRooms(fullFloors, { q: "vikram", mode: "full" });
    expect(full.flatMap((f) => f.rooms.map((r) => r.number))).toEqual(["209"]);

    const restrictedFloors: DashboardFloor<RestrictedRoomView>[] = fullFloors.map((floor) => ({
      ...floor,
      rooms: floor.rooms.map((room) => restrictedRoom(room)),
    }));
    const restricted = filterRooms(restrictedFloors, { q: "vikram", mode: "restricted" });
    expect(restricted).toHaveLength(0);
  });

  it("combines status, floor and query", () => {
    const result = filterRooms(fullFloors, {
      status: "OCCUPIED",
      floorId: "f2",
      q: "vik",
      mode: "full",
    });
    expect(result.flatMap((f) => f.rooms.map((r) => r.number))).toEqual(["209"]);
  });

  it("returns empty when nothing matches", () => {
    const result = filterRooms(fullFloors, { q: "zzz", mode: "full" });
    expect(result).toEqual([]);
  });
});
