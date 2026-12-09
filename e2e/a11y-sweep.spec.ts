import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("a11y sweep admin", () => {
  test.use({ storageState: AUTH.admin });

  test("admin pages and overlays", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(180_000);

    const pages = [
      "/dashboard",
      "/stays",
      "/reports",
      "/layout-manager",
      "/users",
      "/settings",
      "/audit",
      "/more",
    ];
    for (const path of pages) {
      await page.goto(path);
      await expectNoA11yViolations(page);
    }

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").click();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press("Escape");

    await visibleTestId(page, "room-card-105").click();
    await visibleTestId(page, "action-check-in").click();
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await page.goto("/users");
    await visibleTestId(page, "add-user").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press("Escape");

    await page.goto("/layout-manager");
    await visibleTestId(page, "bulk-add-1").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press("Escape");

    await page.goto("/dashboard");
    await visibleTestId(page, "command-palette-trigger").click();
    await expect(visibleTestId(page, "command-palette")).toBeVisible();
    await page.getByTestId("command-palette-input").fill("101");
    await expect(page.getByTestId("command-room-101")).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press("Escape");

    await page.goto("/settings");
    await visibleTestId(page, "create-share-link").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("keyboard: Tab to search then room card, Enter opens, Esc closes", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "dashboard-search")).toBeVisible();

    let reachedSearch = false;
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return el?.getAttribute("data-testid") ?? el?.tagName ?? "";
      });
      if (focused === "dashboard-search") {
        reachedSearch = true;
        break;
      }
    }
    expect(reachedSearch).toBe(true);

    let reachedCard = false;
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return el?.getAttribute("data-testid") ?? "";
      });
      if (focused.startsWith("room-card-")) {
        reachedCard = true;
        break;
      }
    }
    expect(reachedCard).toBe(true);

    const focusedCard = await page.evaluate(
      () => (document.activeElement as HTMLElement | null)?.getAttribute("data-testid") ?? "",
    );
    await page.keyboard.press("Enter");
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(visibleTestId(page, "room-sheet")).toHaveCount(0);
    await expect
      .poll(async () =>
        page.evaluate(() =>
          (document.activeElement as HTMLElement | null)?.getAttribute("data-testid"),
        ),
      )
      .toBe(focusedCard);
  });
});

test.describe("a11y sweep staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff pages", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    for (const path of ["/dashboard", "/reports", "/more"]) {
      await page.goto(path);
      await expectNoA11yViolations(page);
    }
  });
});

test.describe("a11y sweep superadmin", () => {
  test.use({ storageState: AUTH.superadmin });

  test("superadmin users page", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/users");
    await expectNoA11yViolations(page);
  });
});

test.describe("a11y sweep public", () => {
  test.use({ storageState: AUTH.admin });

  test("public share board", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await visibleTestId(page, "create-share-link").click();
    await page.getByTestId("share-link-label").fill("A11y share");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    await guestPage.goto(url);
    await expect(guestPage.getByTestId("share-board")).toBeVisible();
    await expectNoA11yViolations(guestPage);
    await guest.close();
  });
});
