import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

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

test.describe("stay lifecycle desktop", () => {
  test.use({ storageState: AUTH.admin });

  test("full lifecycle on room 105", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "AVAILABLE");
    await visibleTestId(page, "room-card-105").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await visibleTestId(page, "action-check-in").click();

    await expect(page.getByTestId("check-in-dialog")).toBeVisible();
    await fillGuestRow(page, 0, {
      fullName: "E2E Guest One",
      phone: "9876500101",
      idNumber: "ID1001",
    });
    await page.getByTestId("add-guest-row").click();
    await fillGuestRow(page, 1, {
      fullName: "E2E Guest Two",
      phone: "9876500102",
      idNumber: "ID1002",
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
    await expect(page.getByTestId("room-sheet").getByText("E2E Guest One")).toBeVisible();
    await expect(page.getByTestId("room-sheet").getByText("E2E Guest Two")).toBeVisible();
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

  test("validation errors are shown inline", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-105").click();
    await visibleTestId(page, "action-check-in").click();
    await page.getByTestId("check-in-next").click();
    await expect(
      page.getByTestId("guest-row-0").locator("[data-slot=form-message]").first(),
    ).toBeVisible();
  });

  test("capacity blocks extra guests", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-102").click();
    await visibleTestId(page, "action-check-in").click();
    await expect(page.getByTestId("add-guest-row")).toBeDisabled();
  });

  test("move stay from 106 to 210", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-106").click();
    await visibleTestId(page, "action-check-in").click();
    await fillGuestRow(page, 0, {
      fullName: "Move Guest",
      phone: "9876500201",
      idNumber: "MV1001",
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

  test("cancel stay frees the room", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-108").click();
    await visibleTestId(page, "action-check-in").click();
    await fillGuestRow(page, 0, {
      fullName: "Cancel Guest",
      phone: "9876500301",
      idNumber: "CN1001",
    });
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("nights-1").click();
    await page.getByTestId("check-in-next").click();
    await page.getByTestId("check-in-submit").click();
    await expect(page.getByText(/Checked in 1 guests to room 108/)).toBeVisible();
    await closeOverlays(page);

    await visibleTestId(page, "room-card-108").click();
    await page.getByRole("button", { name: "More" }).click();
    await page.getByTestId("action-cancel-stay").click();
    await page.getByLabel("Reason").fill("Booked by mistake");
    await page.getByTestId("cancel-stay-submit").click();
    await expect(page.getByText(/Cancelled stay in room 108/)).toBeVisible();
    await closeOverlays(page);
    await expect(visibleTestId(page, "room-card-108")).toHaveAttribute("data-status", "AVAILABLE");
  });

  test("sheet and check-in a11y plus screenshots", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "covered on desktop and mobile");

    await page.goto("/dashboard");
    await runUiQa(page);
    await visibleTestId(page, "room-card-101").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await expectNoA11yViolations(page);
    await snap(page, "room-sheet-occupied");

    if (info.project.name === "desktop") {
      await closeOverlays(page);
      await visibleTestId(page, "room-card-105").click();
      await visibleTestId(page, "action-check-in").click();
      await expect(page.getByTestId("check-in-dialog")).toBeVisible();
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
      await expectNoA11yViolations(page);
      await snap(page, "check-in-step-1");
      await fillGuestRow(page, 0, {
        fullName: "Snap Guest",
        phone: "9876500401",
        idNumber: "SN1001",
      });
      await page.getByTestId("check-in-next").click();
      await expect(page.getByTestId("nights-1")).toBeVisible();
      await expectNoA11yViolations(page);
      await page.getByTestId("nights-1").click();
      await page.getByTestId("check-in-next").click();
      await expect(page.getByTestId("check-in-submit")).toBeVisible();
      await expectNoA11yViolations(page);
      await snap(page, "check-in-review");
    }
  });
});

test.describe("stay lifecycle mobile", () => {
  test.use({ storageState: AUTH.admin });

  test("check-in works on mobile drawer", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-107").tap();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await visibleTestId(page, "action-check-in").tap();
    await expect(page.getByTestId("check-in-dialog")).toBeVisible();
    await fillGuestRow(page, 0, {
      fullName: "Mobile Guest",
      phone: "9876500501",
      idNumber: "MB1001",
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
  });
});

test.describe("stay lifecycle staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff sheet has no actions or guest names", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByTestId("action-check-in")).toHaveCount(0);
    await expect(page.getByTestId("action-check-out")).toHaveCount(0);
  });
});
