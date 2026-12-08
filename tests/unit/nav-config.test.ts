import { describe, expect, it } from "vitest";
import { isKeyboardOpen, navForRole } from "@/components/shell/nav-config";

describe("nav-config", () => {
  it("tabs per role", () => {
    const admin = navForRole("ADMIN");
    expect(admin.tabs.map((t) => t.key)).toEqual(["dashboard", "stays", "reports", "more"]);

    const staff = navForRole("STAFF");
    expect(staff.tabs.map((t) => t.key)).toEqual(["dashboard", "reports", "more"]);
  });

  it("showFab per role", () => {
    expect(navForRole("SUPER_ADMIN").showFab).toBe(true);
    expect(navForRole("ADMIN").showFab).toBe(true);
    expect(navForRole("STAFF").showFab).toBe(false);
  });

  it("ready filtering hides unfinished sidebar items", () => {
    const admin = navForRole("ADMIN");
    const keys = admin.groups.flatMap((g) => g.items.map((i) => i.key));
    expect(keys).toEqual(["dashboard", "stays", "layout", "users", "settings"]);
    expect(keys).not.toContain("reports");
    expect(keys).not.toContain("audit");
  });

  it("moreItems for staff are empty in the Setup group", () => {
    expect(navForRole("STAFF").moreItems).toEqual([]);
    expect(navForRole("ADMIN").moreItems.map((i) => i.key)).toEqual([
      "layout",
      "users",
      "settings",
    ]);
  });

  it("isKeyboardOpen detects shrunk visual viewport", () => {
    expect(isKeyboardOpen(500, 800)).toBe(true);
    expect(isKeyboardOpen(700, 800)).toBe(false);
  });
});
