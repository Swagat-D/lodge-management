import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { toRestrictedRoomView } from "@/lib/dto/rooms";

describe("toRestrictedRoomView", () => {
  const room = {
    _id: new Types.ObjectId(),
    number: "101",
    floorId: new Types.ObjectId(),
    type: "DOUBLE" as const,
    capacity: 2,
    isUnderMaintenance: false,
    maintenanceNote: undefined,
  };

  const stay = {
    _id: new Types.ObjectId(),
    checkInAt: new Date("2026-12-10T10:00:00Z"),
    expectedCheckOutAt: new Date("2026-12-14T05:30:00Z"),
    guests: [
      {
        _id: new Types.ObjectId(),
        fullName: "Secret Guest",
        phone: "9876543210",
        idType: "AADHAAR" as const,
        idNumber: "AAAA1111",
        isPrimary: true,
      },
    ],
    purpose: "Holiday",
    notes: "VIP",
  };

  it("restricted view has exactly the documented keys", () => {
    const view = toRestrictedRoomView(room, stay, new Date("2026-12-12T10:00:00Z"), "Asia/Kolkata");
    expect(Object.keys(view).sort()).toEqual(
      [
        "capacity",
        "expectedCheckOutAt",
        "floorId",
        "guestCount",
        "id",
        "isUnderMaintenance",
        "maintenanceNote",
        "number",
        "status",
        "type",
      ].sort(),
    );
  });

  it("restricted view JSON contains no guest name or phone", () => {
    const view = toRestrictedRoomView(room, stay, new Date("2026-12-12T10:00:00Z"), "Asia/Kolkata");
    const json = JSON.stringify(view);
    expect(json).not.toContain("Secret Guest");
    expect(json).not.toContain("9876543210");
    expect(json).not.toContain("Holiday");
    expect(json).not.toContain("VIP");
  });
});
