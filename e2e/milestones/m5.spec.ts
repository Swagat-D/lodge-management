import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { AUTH } from "../helpers/login";
import { collectBodies, expectNoPii } from "../helpers/pii";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("M5 milestone demo admin", () => {
  test.use({ storageState: AUTH.admin });

  test("desktop create Front desk TV link, public board, tv mode, revoke", async ({
    page,
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/settings");
    await expect(visibleTestId(page, "share-links-card")).toBeVisible();
    await visibleTestId(page, "create-share-link").click();
    await page.getByTestId("share-link-label").fill("Front desk TV");
    await page.getByTestId("create-share-link-submit").click();
    await expect(page.getByTestId("share-link-url")).toBeVisible();
    const url = await page.getByTestId("share-link-url").inputValue();
    expect(url).toContain("/share/");
    await visibleTestId(page, "copy-share-link").click();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(guestPage.getByTestId("share-board")).toBeVisible();
    await expect(guestPage.getByTestId("room-card-101")).toBeVisible();
    await expect(guestPage.getByText("Live view · updates every 30 seconds")).toBeVisible();

    await guestPage.goto(`${url}?tv=1`);
    await expect(guestPage.getByTestId("share-board-tv")).toBeVisible();
    await expect(guestPage.getByText("Live availability")).toHaveCount(0);
    const fontSize = await guestPage.getByTestId("room-card-101").evaluate((el) => {
      const num = el.querySelector("[data-room-number]");
      return num ? Number.parseFloat(getComputedStyle(num).fontSize) : 0;
    });
    expect(fontSize).toBeGreaterThanOrEqual(24);

    await page.keyboard.press("Escape");
    await expect(visibleTestId(page, "share-links-card")).toBeVisible();
    await page
      .locator('[data-testid^="revoke-share-link-"]')
      .filter({ visible: true })
      .first()
      .click();
    await page.getByTestId("confirm-revoke-share-link").click();
    await expect(page.getByText("Share link revoked")).toBeVisible();

    await guestPage.goto(url);
    await expect(guestPage.getByText("This link is invalid or has expired.")).toBeVisible();
    await guest.close();
  });
});

test.describe("M5 milestone demo staff", () => {
  test.use({ storageState: AUTH.staff });

  test("mobile staff Home shows View only and payloads have no PII", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    const getBodies = collectBodies(page);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "restricted-pill")).toBeVisible();
    await expect(visibleTestId(page, "restricted-pill")).toContainText("View only");
    await expect(page.getByTestId("fab-check-in")).toHaveCount(0);
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByText("Priya Nair")).toHaveCount(0);

    const html = await page.content();
    const bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
  });
});
