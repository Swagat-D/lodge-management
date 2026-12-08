import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { DashboardData } from "@/lib/dto/dashboard";
import { getDashboard } from "@/lib/services/dashboard";
import { getToday } from "@/lib/services/today";

export async function getDashboardForViewer(): Promise<DashboardData> {
  const user = await requirePagePermission("dashboard:read");
  const mode = can(user.role, "guest:read") ? "full" : "restricted";
  const now = new Date();
  const [data, today] = await Promise.all([getDashboard({ mode, now }), getToday({ mode, now })]);
  return { ...data, today };
}

// TODO(M5.2): getDashboardForShareToken(token)
