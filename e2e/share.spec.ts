import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("share links admin", () => {
  test.use({ storageState: AUTH.admin });

  test("create link, open it logged-out, see board, revoke, link 404s", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);

    await page.goto("/settings");
    await expect(page.getByTestId("share-links-card")).toBeVisible();
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Front desk TV");
    await page.getByTestId("create-share-link-submit").click();
    await expect(page.getByTestId("share-link-url")).toBeVisible();
    const url = await page.getByTestId("share-link-url").inputValue();
    expect(url).toContain("/share/");

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(
      guestPage
        .getByTestId("room-card-101")
        .or(guestPage.locator('[data-status="OCCUPIED"]').first()),
    ).toBeVisible();
    await expect(guestPage.getByTestId("share-board")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("share-links-card")).toBeVisible();

    const revoke = page.locator('[data-testid^="revoke-share-link-"]').filter({ visible: true });
    await expect(revoke.first()).toBeVisible();
    await revoke.first().click();
    await page.getByTestId("confirm-revoke-share-link").click();
    await expect(page.getByText("Share link revoked")).toBeVisible();

    await guestPage.reload();
    await expect(guestPage.getByText("This link is invalid or has expired.")).toBeVisible();
    await guest.close();
  });

  test("invalid token shows not found", async ({ browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await guest.newPage();
    await page.goto("/share/not-a-real-token-value-xxxxxxxx");
    await expect(page.getByText("This link is invalid or has expired.")).toBeVisible();
    await guest.close();
  });

  test("tv mode hides chrome", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("TV mode");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(`${url}?tv=1`);
    await expect(guestPage.getByTestId("share-board-tv")).toBeVisible();
    await expect(guestPage.getByText("Live availability")).toHaveCount(0);
    const fontSize = await guestPage.getByTestId("room-card-101").evaluate((el) => {
      const num = el.querySelector("[data-room-number]");
      return num ? Number.parseFloat(getComputedStyle(num).fontSize) : 0;
    });
    expect(fontSize).toBeGreaterThanOrEqual(24);
    await guest.close();
  });

  test("share page has noindex meta", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Meta check");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    const robots = await guestPage.locator('meta[name="robots"]').getAttribute("content");
    expect(robots ?? "").toMatch(/noindex/i);
    await guest.close();
  });

  test("share and settings screenshots", async ({ page, browser }, info) => {
    test.skip(info.project.name === "tablet", "covered on desktop and mobile");
    test.setTimeout(90_000);

    await page.goto("/settings");
    await expect(page.getByTestId("share-links-card")).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "settings-share");

    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Screenshot board");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({
      storageState: { cookies: [], origins: [] },
      viewport:
        info.project.name === "mobile" ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(guestPage.getByTestId("share-board")).toBeVisible();
    await runUiQa(guestPage, { shell: false });
    await expectNoA11yViolations(guestPage);
    await snap(guestPage, "share-board");

    await guestPage.goto(`${url}?tv=1`);
    await expect(guestPage.getByTestId("share-board-tv")).toBeVisible();
    await snap(guestPage, "share-board-tv");
    await guest.close();
  });
});
