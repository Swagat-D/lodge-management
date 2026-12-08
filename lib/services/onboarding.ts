import { connectDB } from "@/lib/db/connect";
import { Room } from "@/lib/db/models/room";
import { ShareLink } from "@/lib/db/models/share-link";
import { User } from "@/lib/db/models/user";
import type { Actor } from "@/lib/types";
import { getSettings, updateSettings, type SettingsView } from "@/lib/services/settings";

export type SetupStepKey = "profile" | "rooms" | "staff" | "share";

export type SetupStep = {
  key: SetupStepKey;
  done: boolean;
  optional: boolean;
};

export type SetupStatus = {
  steps: SetupStep[];
  completed: number;
  total: 4;
  isComplete: boolean;
  dismissed: boolean;
};

export async function getSetupStatus(): Promise<SetupStatus> {
  await connectDB();
  const [settings, roomCount, staffCount, shareCount] = await Promise.all([
    getSettings(),
    Room.countDocuments({ isArchived: false }),
    User.countDocuments({ role: "STAFF" }),
    ShareLink.countDocuments({}),
  ]);

  const steps: SetupStep[] = [
    {
      key: "profile",
      done: settings.lodgeName !== "My Lodge",
      optional: false,
    },
    {
      key: "rooms",
      done: roomCount > 0,
      optional: false,
    },
    {
      key: "staff",
      done: staffCount > 0,
      optional: true,
    },
    {
      key: "share",
      done: shareCount > 0,
      optional: true,
    },
  ];

  const completed = steps.filter((step) => step.done).length;

  return {
    steps,
    completed,
    total: 4,
    isComplete: completed === 4,
    dismissed: settings.setupDismissedAt !== null,
  };
}

export async function dismissSetup(actor: Actor): Promise<SettingsView> {
  return updateSettings({ setupDismissedAt: new Date() }, actor);
}
