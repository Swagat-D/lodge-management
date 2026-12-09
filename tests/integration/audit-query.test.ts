import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  forbidden: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
  headers: vi.fn(),
}));

import { getSessionUser } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { User } from "@/lib/db/models/user";
import { getAuditPage } from "@/lib/queries/audit";
import { listAudit, logAudit } from "@/lib/services/audit";
import { actionsForCategory } from "@/lib/utils/audit-labels";

const getSessionUserMock = vi.mocked(getSessionUser);

async function seedAdmin() {
  const user = await User.create({
    name: "Admin",
    email: "admin@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  getSessionUserMock.mockResolvedValue({
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: "ADMIN",
  });
  return user;
}

describe("audit query", () => {
  beforeEach(() => {
    getSessionUserMock.mockReset();
  });

  it("DTO has no meta key", async () => {
    const user = await seedAdmin();
    await logAudit({
      actorId: String(user._id),
      action: "STAY_CHECK_IN",
      entity: "stay",
      entityId: "stay-1",
      summary: "Checked in 1 guest to room 105",
      meta: { phone: "9876500105", secret: true },
    });

    const page = await getAuditPage({});
    expect(page.items).toHaveLength(1);
    const row = page.items[0]!;
    expect(row).not.toHaveProperty("meta");
    expect(JSON.stringify(row)).not.toContain("9876500105");
    expect(JSON.stringify(row)).not.toContain("secret");
  });

  it("category filter maps to the right actions", async () => {
    const user = await seedAdmin();
    await logAudit({
      actorId: String(user._id),
      action: "STAY_CHECK_IN",
      entity: "stay",
      summary: "Checked in 1 guest to room 105",
    });
    await logAudit({
      actorId: String(user._id),
      action: "USER_CREATE",
      entity: "user",
      summary: "Created user",
    });
    await logAudit({
      actorId: String(user._id),
      action: "LOGIN",
      entity: "session",
      summary: "Signed in",
    });

    const stays = await getAuditPage({ category: "stay" });
    expect(stays.items).toHaveLength(1);
    expect(stays.items[0]?.action).toBe("STAY_CHECK_IN");

    const users = await getAuditPage({ category: "user" });
    expect(users.items).toHaveLength(1);
    expect(users.items[0]?.action).toBe("USER_CREATE");

    const stayActions = actionsForCategory("stay");
    const listed = await listAudit({ page: 1, pageSize: 50, actions: stayActions });
    expect(listed.items.every((item) => stayActions.includes(item.action))).toBe(true);
  });

  it("pagination", async () => {
    const user = await seedAdmin();
    for (let i = 0; i < 3; i += 1) {
      await logAudit({
        actorId: String(user._id),
        action: "LOGIN",
        entity: "session",
        summary: `Sign-in ${i}`,
      });
    }

    const page1 = await getAuditPage({ page: "1", pageSize: "2" });
    expect(page1.total).toBe(3);
    expect(page1.items).toHaveLength(2);
    expect(page1.page).toBe(1);
    expect(page1.pageSize).toBe(2);

    const page2 = await getAuditPage({ page: "2", pageSize: "2" });
    expect(page2.items).toHaveLength(1);
    expect(page2.page).toBe(2);
  });
});
