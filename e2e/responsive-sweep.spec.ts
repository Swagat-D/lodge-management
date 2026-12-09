import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

async function assertNoOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(overflow, "page must not overflow horizontally").toBe(true);
}

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("responsive sweep admin", () => {
  test.use({ storageState: AUTH.admin });

  test("tablet and desktop pages", async ({ page }, info) => {
    test.skip(info.project.name === "mobile", "covered by mobile-sweep");
    test.setTimeout(180_000);

    const screens: { name: string; path: string; heading: RegExp | string }[] = [
      { name: "dashboard", path: "/dashboard", heading: /Home|Dashboard|Sunrise/i },
      { name: "stays", path: "/stays", heading: "Stays" },
      { name: "reports", path: "/reports", heading: "Reports" },
      { name: "layout", path: "/layout-manager", heading: "Lodge layout" },
      { name: "users", path: "/users", heading: "Users" },
      { name: "settings", path: "/settings", heading: "Settings" },
      { name: "audit", path: "/audit", heading: "Audit log" },
      { name: "more", path: "/more", heading: "More" },
    ];

    for (const screen of screens) {
      await page.goto(screen.path);
      await assertNoOverflow(page);
      await expect(page.getByRole("heading", { name: screen.heading }).first()).toBeVisible();
      await snap(page, `${screen.name}-sweep`);
    }

    // Audit was added after 7.2 — also snap mobile via project skip above; for tablet/desktop done.
    await page.goto("/dashboard");
    const roomId = await visibleTestId(page, "room-card-101").getAttribute("data-room-id");
    expect(roomId).toBeTruthy();
    await page.goto(`/rooms/${roomId}`);
    await assertNoOverflow(page);
    await expect(page.getByRole("heading", { name: /Room 101/i }).first()).toBeVisible();
    await snap(page, "room-detail-sweep");
  });
});

test.describe("responsive sweep mobile audit", () => {
  test.use({ storageState: AUTH.admin });

  test("mobile audit page since 7.2", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/audit");
    await assertNoOverflow(page);
    await expect(page.getByRole("heading", { name: "Audit log" }).first()).toBeVisible();
    await snap(page, "audit-sweep");
  });
});
