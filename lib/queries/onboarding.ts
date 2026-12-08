import "server-only";

import { requirePagePermission } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Room } from "@/lib/db/models/room";
import { getSetupStatus, type SetupStatus } from "@/lib/services/onboarding";
import { getSettings, type SettingsView } from "@/lib/services/settings";
import type { SessionUser } from "@/lib/types";

export type DashboardHomeData = {
  user: SessionUser;
  settings: SettingsView;
  setup: SetupStatus;
  roomCount: number;
};

export async function getDashboardHomeData(): Promise<DashboardHomeData> {
  const user = await requirePagePermission("dashboard:read");
  await connectDB();
  const [settings, setup, roomCount] = await Promise.all([
    getSettings(),
    getSetupStatus(),
    Room.countDocuments({ isArchived: false }),
  ]);
  return { user, settings, setup, roomCount };
}
