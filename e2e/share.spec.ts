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

  test("a live link can be copied again later, and deleting it stops it working", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);
    await page.goto("/settings");
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Lobby TV again");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();
    await page.keyboard.press("Escape");

    const row = page.locator('[data-testid^="share-link-row-"]', { hasText: "Lobby TV again" });
    await row.getByRole("button", { name: "Lobby TV again", exact: true }).click();
    await expect(page.getByTestId("share-link-sheet")).toBeVisible();
    await expect(page.getByTestId("share-link-url")).toHaveValue(url);
    await expect(page.getByTestId("share-link-qr")).toBeVisible();

    await page.getByTestId("delete-share-link-sheet").click();
    await expect(page.getByText("is live. Deleting it stops it working")).toBeVisible();
    await page.getByTestId("confirm-delete-share-link").click();
    await expect(page.getByText("Share link deleted")).toBeVisible();
    await expect(row).toHaveCount(0);

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(guestPage.getByText("This link is invalid or has expired.")).toBeVisible();
    await guest.close();
  });

  test("share links paginate after six", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(90_000);
    await page.goto("/settings");
    const rows = page.locator('[data-testid^="share-link-row-"]');
    const existing = await rows.count();
    // Six cards per page (product decision, Dec 2026: cards in a 3-column grid).
    for (let i = existing; i < 7; i++) {
      await page.getByTestId("create-share-link").filter({ visible: true }).click();
      await page.getByTestId("share-link-label").fill(`Screen ${i + 1}`);
      await page.getByTestId("create-share-link-submit").click();
      await expect(page.getByTestId("share-link-url")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    await expect(page.getByTestId("share-links-pagination")).toBeVisible();
    await expect(rows).toHaveCount(6);
    await page.getByTestId("share-links-next").click();
    await expect(rows.first()).toBeVisible();
  });

  test("the board has its own light/dark switch, light by default", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);
    // Put the app itself in dark mode.
    await page.goto("/dashboard");
    await page.evaluate(() => localStorage.setItem("theme", "dark"));
    await page.goto("/settings");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Theme check");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    // Same browser: the board ignores the app's dark theme and starts light.
    await page.goto(url);
    // React streams the board into a hidden holder before swapping it in; count only the visible one.
    await expect(page.getByTestId("share-board").filter({ visible: true })).toBeVisible();
    const board = page.getByTestId("share-board").filter({ visible: true });
    await expect(board).toHaveClass(/theme-light/);
    await page.getByTestId("share-theme-toggle").filter({ visible: true }).click();
    await expect(board).toHaveClass(/theme-dark/);
    await page.reload();
    await expect(page.getByTestId("share-board").filter({ visible: true })).toHaveClass(
      /theme-dark/,
    );
    await page.getByTestId("share-theme-toggle").filter({ visible: true }).click();
    await expect(page.getByTestId("share-board").filter({ visible: true })).toHaveClass(
      /theme-light/,
    );

    // The app's own theme is untouched.
    await page.goto("/settings");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.evaluate(() => localStorage.setItem("theme", "light"));

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(guestPage.getByTestId("share-board").filter({ visible: true })).toHaveClass(
      /theme-light/,
    );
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
