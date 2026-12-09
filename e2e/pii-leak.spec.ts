import { expect, test } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { collectBodies, expectNoPii } from "./helpers/pii";

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("pii leak staff", () => {
  test.use({ storageState: AUTH.staff });

  test("dashboard has no PII in HTML or RSC payloads", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const getBodies = collectBodies(page);
    await page.goto("/dashboard");
    await expect(page.getByTestId("room-card-101").filter({ visible: true })).toBeVisible();
    await page.getByTestId("room-card-101").filter({ visible: true }).click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    const html = await page.content();
    const bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
  });

  test("room detail page has no PII", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const getBodies = collectBodies(page);
    await page.goto("/dashboard");
    const card = page.getByTestId("room-card-209").filter({ visible: true });
    await expect(card).toBeVisible();
    const roomId = await card.getAttribute("data-room-id");
    expect(roomId).toBeTruthy();
    await page.goto(`/rooms/${roomId}`);
    await expect(page.getByTestId("room-detail")).toBeVisible();
    const html = await page.content();
    const bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
  });

  test("command palette search for a guest name returns nothing", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const getBodies = collectBodies(page);
    await page.goto("/dashboard");
    await expect(page.getByTestId("room-card-101").filter({ visible: true })).toBeVisible();
    await page.getByTestId("command-palette-trigger").click();
    await expect(page.getByTestId("command-palette")).toBeVisible();
    await page.getByTestId("command-palette-input").fill("Aarav");
    await expect(page.getByText("No results.")).toBeVisible();
    await expect(page.locator("[cmdk-item]")).toHaveCount(0);
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    const bodies = await getBodies();
    await expectNoPii(bodies);
  });

  test("forbidden pages for staff", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    for (const path of ["/stays", "/users", "/layout-manager", "/audit", "/settings"]) {
      const getBodies = collectBodies(page);
      await page.goto(path);
      await expect(page.getByText("You don't have access to this page")).toBeVisible();
      const html = await page.content();
      const bodies = await getBodies();
      await expectNoPii(`${html}\n${bodies}`);
    }
  });

  test("reports page has no PII for staff", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const getBodies = collectBodies(page);
    await page.goto("/reports");
    await expect(page.getByTestId("reports-page").filter({ visible: true })).toBeVisible();
    await expect(page.getByTestId("guest-register")).toHaveCount(0);
    const html = await page.content();
    const bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
  });

  test("staff guest export is 403", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const response = await page.request.get("/api/export?type=guests&format=csv&preset=this-month");
    expect(response.status()).toBe(403);
  });
});

test.describe("pii leak public share", () => {
  test.use({ storageState: AUTH.admin });

  test("public share board has no PII", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("PII check");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    const getBodies = collectBodies(guestPage);
    await guestPage.goto(url);
    await expect(guestPage.getByTestId("share-board")).toBeVisible();
    let html = await guestPage.content();
    let bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);

    await guestPage.goto(`${url}?tv=1`);
    await expect(guestPage.getByTestId("share-board-tv")).toBeVisible();
    html = await guestPage.content();
    bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
    await guest.close();
  });
});
