import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { AUTH } from "../helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

async function closeOverlays(page: Page) {
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press("Escape");
  }
  await expect(page.locator('[data-testid="room-sheet"]').filter({ visible: true })).toHaveCount(0);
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

test.describe("M3 milestone demo admin", () => {
  test.use({ storageState: AUTH.admin });

  test("room 105 check-in, extend, capacity block, check-out", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "AVAILABLE");
    await visibleTestId(page, "room-card-105").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await visibleTestId(page, "action-check-in").click();

    await expect(page.getByTestId("check-in-dialog")).toBeVisible();
    await fillGuestRow(page, 0, {
      fullName: "M3 Guest One",
      phone: "9876501101",
      idNumber: "M31001",
    });
    await page.getByTestId("add-guest-row").click();
    await fillGuestRow(page, 1, {
      fullName: "M3 Guest Two",
      phone: "9876501102",
      idNumber: "M31002",
    });
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("nights-2").click();
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("check-in-submit").click();
    await expect(page.getByText("Checked in 2 guests to room 105")).toBeVisible();
    await closeOverlays(page);
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "OCCUPIED");

    await visibleTestId(page, "room-card-105").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await expect(page.getByTestId("room-sheet").getByText("M3 Guest One")).toBeVisible();
    await expect(page.getByTestId("room-sheet").getByText("M3 Guest Two")).toBeVisible();
    await expect(visibleTestId(page, "action-add-guest")).toBeDisabled();

    await visibleTestId(page, "action-extend").click();
    await page.getByRole("button", { name: "+1 night" }).click();
    await page.getByTestId("extend-submit").click();
    await expect(page.getByText("Stay extended")).toBeVisible();

    await visibleTestId(page, "action-check-out").click();
    await page.getByTestId("confirm-check-out").click();
    await expect(page.getByText("Checked out room 105")).toBeVisible();
    await closeOverlays(page);
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "AVAILABLE");
  });

  test("check in on 106 then move to 210", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-106").click();
    await visibleTestId(page, "action-check-in").click();
    await fillGuestRow(page, 0, {
      fullName: "M3 Move Guest",
      phone: "9876501201",
      idNumber: "M31201",
    });
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("nights-1").click();
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("check-in-submit").click();
    await expect(page.getByText(/Checked in 1 guests to room 106/)).toBeVisible();
    await closeOverlays(page);

    await visibleTestId(page, "room-card-106").click();
    await visibleTestId(page, "action-move").click();
    await page.getByTestId("move-target-210").click();
    await page.getByTestId("confirm-move").click();
    await expect(page.getByText(/Moved stay from room 106/)).toBeVisible();
    await closeOverlays(page);
    await expect(visibleTestId(page, "room-card-106")).toHaveAttribute("data-status", "AVAILABLE");
    await expect(visibleTestId(page, "room-card-210")).toHaveAttribute("data-status", "OCCUPIED");
  });

  test("mobile check-in on 107 then stays card", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-107").tap();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Room 107" })).toHaveAttribute(
      "data-slot",
      "drawer-popup",
    );
    await visibleTestId(page, "action-check-in").tap();
    await expect(page.getByTestId("check-in-dialog")).toBeVisible();
    await expect(page.getByRole("dialog", { name: /Check in/ })).toHaveAttribute(
      "data-slot",
      "drawer-popup",
    );
    await fillGuestRow(page, 0, {
      fullName: "M3 Mobile Guest",
      phone: "9876501301",
      idNumber: "M31301",
    });
    await page.getByTestId("check-in-next").tap();
    await page.getByTestId("nights-1").tap();
    await page.getByTestId("check-in-next").tap();
    await expect(page.getByTestId("check-in-submit")).toBeVisible();
    await expect(page.getByTestId("check-in-submit")).toBeEnabled({ timeout: 10_000 });
    await page.getByTestId("check-in-submit").click();
    await expect(page.getByText(/Checked in 1 guests to room 107/)).toBeVisible();
    await closeOverlays(page);
    await expect(visibleTestId(page, "room-card-107")).toHaveAttribute("data-status", "OCCUPIED");

    await page.goto("/stays");
    await expect(page.getByTestId("stays-page")).toBeVisible();
    const card = page.getByTestId("stay-card-107").filter({ visible: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText("M3 Mobile Guest");
  });
});

test.describe("M3 milestone demo staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff room 101 sheet shows status only", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await expect(page.getByTestId("room-sheet")).toContainText(/Occupied|Due out/);
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByTestId("action-check-in")).toHaveCount(0);
    await expect(page.getByTestId("action-check-out")).toHaveCount(0);
  });
});
