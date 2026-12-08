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
    for (const path of ["/stays", "/users", "/layout-manager"]) {
      const getBodies = collectBodies(page);
      await page.goto(path);
      await expect(page.getByText("You don't have access to this page")).toBeVisible();
      const html = await page.content();
      const bodies = await getBodies();
      await expectNoPii(`${html}\n${bodies}`);
    }
  });
});
