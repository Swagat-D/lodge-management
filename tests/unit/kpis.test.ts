import { describe, expect, it } from "vitest";
import { computeKpis } from "@/lib/services/dashboard";
import type { RoomStatus } from "@/lib/types";

function room(status: RoomStatus, guestCount = 0) {
  return { status, guestCount };
}

describe("computeKpis", () => {
  it("seed-like distribution gives 13.8%", () => {
    const rooms = [
      ...Array.from({ length: 25 }, () => room("AVAILABLE")),
      room("OCCUPIED", 1),
      room("OCCUPIED", 2),
      room("OCCUPIED", 3),
      room("DUE_OUT", 2),
      room("MAINTENANCE"),
    ];
    expect(computeKpis(rooms)).toEqual({
      totalRooms: 30,
      available: 25,
      occupied: 3,
      dueOut: 1,
      maintenance: 1,
      guestsInHouse: 8,
      occupancyPct: 13.8,
    });
  });

  it("all maintenance → 0% without division by zero", () => {
    const rooms = [room("MAINTENANCE"), room("MAINTENANCE"), room("MAINTENANCE")];
    expect(computeKpis(rooms)).toEqual({
      totalRooms: 3,
      available: 0,
      occupied: 0,
      dueOut: 0,
      maintenance: 3,
      guestsInHouse: 0,
      occupancyPct: 0,
    });
  });

  it("guestsInHouse sums guestCount for occupied and due-out", () => {
    const rooms = [
      room("AVAILABLE", 0),
      room("OCCUPIED", 2),
      room("DUE_OUT", 3),
      room("MAINTENANCE", 1),
    ];
    expect(computeKpis(rooms).guestsInHouse).toBe(5);
  });
});
