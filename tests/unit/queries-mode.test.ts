import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("next/server", () => ({
  connection: vi.fn(async () => undefined),
}));

import { getSessionUser } from "@/lib/auth/session";
import { checkInAction } from "@/lib/actions/stays";

const getSessionUserMock = vi.mocked(getSessionUser);

describe("queries-mode staff actions", () => {
  beforeEach(() => {
    getSessionUserMock.mockReset();
    getSessionUserMock.mockResolvedValue({
      id: "staff-user-id",
      name: "Sam Staff",
      email: "staff@lodge.test",
      role: "STAFF",
    });
  });

  it("checkInAction returns FORBIDDEN for STAFF", async () => {
    const result = await checkInAction({
      roomId: "507f1f77bcf86cd799439011",
      guests: [
        {
          fullName: "Test Guest",
          phone: "9876543210",
          idType: "AADHAAR",
          idNumber: "1234",
          isPrimary: true,
        },
      ],
      checkInAt: new Date(),
      expectedCheckOutAt: new Date(Date.now() + 86_400_000),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("FORBIDDEN");
    }
  });
});
