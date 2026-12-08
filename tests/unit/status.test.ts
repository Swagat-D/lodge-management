import { describe, expect, it } from "vitest";
import { deriveRoomStatus } from "@/lib/utils/status";

const TZ = "Asia/Kolkata";

describe("deriveRoomStatus", () => {
  it("available when no stay", () => {
    expect(deriveRoomStatus({ isUnderMaintenance: false, activeStay: null }, new Date(), TZ)).toBe(
      "AVAILABLE",
    );
  });

  it("maintenance wins over occupied", () => {
    expect(
      deriveRoomStatus(
        {
          isUnderMaintenance: true,
          activeStay: { expectedCheckOutAt: new Date("2026-12-20T05:30:00Z") },
        },
        new Date("2026-12-12T10:00:00Z"),
        TZ,
      ),
    ).toBe("MAINTENANCE");
  });

  it("occupied when checkout is tomorrow", () => {
    expect(
      deriveRoomStatus(
        {
          isUnderMaintenance: false,
          activeStay: { expectedCheckOutAt: new Date("2026-12-14T05:30:00Z") },
        },
        new Date("2026-12-12T10:00:00Z"),
        TZ,
      ),
    ).toBe("OCCUPIED");
  });

  it("due out when checkout date is today in lodge tz", () => {
    // now = 2026-12-12T19:00:00Z (= 13 Dec 00:30 IST)
    // checkout = 2026-12-13T05:30:00Z (= 13 Dec 11:00 IST)
    expect(
      deriveRoomStatus(
        {
          isUnderMaintenance: false,
          activeStay: { expectedCheckOutAt: new Date("2026-12-13T05:30:00Z") },
        },
        new Date("2026-12-12T19:00:00Z"),
        TZ,
      ),
    ).toBe("DUE_OUT");
  });

  it("not due out when checkout is today in UTC but tomorrow in IST", () => {
    // now = noon UTC on Dec 12 → still Dec 12 in IST (17:30)
    // checkout = 2026-12-12T20:00:00Z → Dec 13 01:30 IST (tomorrow in lodge tz)
    expect(
      deriveRoomStatus(
        {
          isUnderMaintenance: false,
          activeStay: { expectedCheckOutAt: new Date("2026-12-12T20:00:00Z") },
        },
        new Date("2026-12-12T12:00:00Z"),
        TZ,
      ),
    ).toBe("OCCUPIED");
  });

  it("overdue (checkout yesterday) is DUE_OUT", () => {
    expect(
      deriveRoomStatus(
        {
          isUnderMaintenance: false,
          activeStay: { expectedCheckOutAt: new Date("2026-12-11T05:30:00Z") },
        },
        new Date("2026-12-12T10:00:00Z"),
        TZ,
      ),
    ).toBe("DUE_OUT");
  });
});
