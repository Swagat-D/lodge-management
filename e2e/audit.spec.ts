import { expect, test, type Page } from "@playwright/test";
import { SEED_PII_STRINGS } from "@/lib/seed/data";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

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

async function checkInRoom105(page: Page, action: "click" | "tap") {
  await page.goto("/dashboard");
  if (action === "tap") {
    await visibleTestId(page, "room-card-105").tap();
  } else {
    await visibleTestId(page, "room-card-105").click();
  }
  await expect(visibleTestId(page, "room-sheet")).toBeVisible();
  if (action === "tap") {
    await visibleTestId(page, "action-check-in").tap();
  } else {
    await visibleTestId(page, "action-check-in").click();
  }
  await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
  await fillGuestRow(page, 0, {
    fullName: "Audit Guest",
    phone: "9876500199",
    idNumber: "AU105",
  });
  if (action === "tap") {
    await page.getByTestId("check-in-next").tap();
    await page.getByTestId("nights-1").tap();
    await page.getByTestId("check-in-next").tap();
    await page.getByTestId("check-in-submit").tap();
  } else {
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("nights-1").click();
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("check-in-submit").click();
  }
  await expect(page.getByText(/Checked in 1 guest to room 105/)).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("audit admin", () => {
  test.use({ storageState: AUTH.admin });

  test("desktop check-in appears in audit with stays filter", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);

    await checkInRoom105(page, "click");

    await page.goto("/audit");
    await expect(visibleTestId(page, "audit-page")).toBeVisible();
    await expect(visibleTestId(page, "audit-table")).toBeVisible();
    const row = visibleTestId(page, "audit-table")
      .locator('[data-testid^="audit-row-"]')
      .filter({ hasText: "to room 105" });
    await expect(row).toBeVisible();
    await expect(row.getByTestId("audit-action-STAY_CHECK_IN")).toContainText("Check-in");

    await visibleTestId(page, "audit-category-stay").click();
    await expect(page).toHaveURL(/category=stay/);
    await expect(
      visibleTestId(page, "audit-table")
        .locator('[data-testid^="audit-row-"]')
        .filter({ hasText: "to room 105" }),
    ).toBeVisible();

    await visibleTestId(page, "audit-category-user").click();
    await expect(page).toHaveURL(/category=user/);
    await expect(
      visibleTestId(page, "audit-table")
        .locator('[data-testid^="audit-row-"]')
        .filter({ hasText: "to room 105" }),
    ).toHaveCount(0);
  });

  test("desktop page body has no seed PII", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/audit");
    await expect(visibleTestId(page, "audit-page")).toBeVisible();
    const body = await page.locator("body").innerText();
    for (const value of SEED_PII_STRINGS) {
      expect(body.includes(value), `leaked: ${value}`).toBe(false);
    }
  });

  test("mobile shows timeline not table", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);
    await checkInRoom105(page, "tap");
    await page.goto("/audit");
    await expect(visibleTestId(page, "audit-timeline")).toBeVisible();
    await expect(page.getByTestId("audit-table")).not.toBeVisible();
  });

  test("audit ui qa and screenshots", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "skip tablet");
    test.setTimeout(60_000);
    if (info.project.name === "mobile") {
      await checkInRoom105(page, "tap");
    } else {
      await checkInRoom105(page, "click");
    }
    await page.goto("/audit");
    await expect(visibleTestId(page, "audit-page")).toBeVisible();
    await runUiQa(page);
    await snap(page, "audit");
  });
});

test.describe("audit staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff cannot open audit", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/audit");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });
});
