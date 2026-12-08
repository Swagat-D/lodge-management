import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { DashboardData } from "@/lib/dto/dashboard";
import { getDashboard } from "@/lib/services/dashboard";

export async function getDashboardForViewer(): Promise<DashboardData> {
  const user = await requirePagePermission("dashboard:read");
  const mode = can(user.role, "guest:read") ? "full" : "restricted";
  return getDashboard({ mode });
}

// TODO(M5.2): getDashboardForShareToken(token)
