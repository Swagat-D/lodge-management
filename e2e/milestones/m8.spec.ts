import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { AUTH } from "../helpers/login";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

async function fillGuestRow(
  page: Page,
  index: number,
  guest: { fullName: string; phone: string; idNumber: string },
) {
  const row = page.getByTestId(`guest-row-${index}`);
  await row.getByLabel("Full name").fill(guest.fullName);
  await row.getByLabel("Phone").fill(guest.phone);
  await row.getByLabel("ID number").fill(guest.idNumber);
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("M8 milestone demo", () => {
  test.use({ storageState: AUTH.admin });

  test("check-in room 105 appears in audit without PII", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-105").click();
    await visibleTestId(page, "action-check-in").click();
    await fillGuestRow(page, 0, {
      fullName: "M8 Demo Guest",
      phone: "9876500808",
      idNumber: "M8105",
    });
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("nights-1").click();
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("check-in-submit").click();
    await expect(page.getByText(/Checked in 1 guest to room 105/)).toBeVisible();

    await page.goto("/audit");
    await expect(visibleTestId(page, "audit-page")).toBeVisible();
    const row = visibleTestId(page, "audit-table")
      .locator('[data-testid^="audit-row-"]')
      .filter({ hasText: /Check-in|to room 105/i });
    await expect(row.first()).toBeVisible();
    await expect(row.first()).toContainText("room 105");
    await expect(row.first()).not.toContainText("M8 Demo Guest");
    await expect(row.first()).not.toContainText("9876500808");
  });

  test("security headers and session cookie", async ({ page, context }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");

    const response = await page.goto("/dashboard");
    expect(response).toBeTruthy();
    const headers = response!.headers();
    expect(headers["x-frame-options"]?.toLowerCase()).toBe("deny");
    expect(headers["x-content-type-options"]?.toLowerCase()).toBe("nosniff");
    expect(headers["permissions-policy"]).toContain("camera=()");

    const cookies = await context.cookies();
    const session = cookies.find((cookie) => cookie.name === SESSION_COOKIE);
    expect(session?.httpOnly).toBe(true);
  });

  test("health endpoint returns db up", async ({ request }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, db: "up" });
  });
});
