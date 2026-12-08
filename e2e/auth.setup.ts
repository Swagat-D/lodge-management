import { test as setup } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { AUTH, loginAs } from "./helpers/login";
import { SEED_PASSWORD, SEED_USERS } from "@/lib/seed/data";

mkdirSync("e2e/.auth", { recursive: true });

const roleFiles = {
  SUPER_ADMIN: AUTH.superadmin,
  ADMIN: AUTH.admin,
  STAFF: AUTH.staff,
} as const;

for (const user of SEED_USERS) {
  const path = roleFiles[user.role];
  const label =
    user.role === "SUPER_ADMIN" ? "superadmin" : user.role === "ADMIN" ? "admin" : "staff";

  setup(`authenticate as ${label}`, async ({ page }) => {
    await loginAs(page, user.email, SEED_PASSWORD);
    await page.context().storageState({ path });
  });
}
