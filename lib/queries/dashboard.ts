import "server-only";

import { notFound } from "next/navigation";
import { connection } from "next/server";
import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { DashboardData } from "@/lib/dto/dashboard";
import { getDashboard } from "@/lib/services/dashboard";
import { resolveShareToken } from "@/lib/services/share-links";
import { getToday } from "@/lib/services/today";

export async function getDashboardForViewer(): Promise<DashboardData> {
  const user = await requirePagePermission("dashboard:read");
  const mode = can(user.role, "guest:read") ? "full" : "restricted";
  const now = new Date();
  const [data, today] = await Promise.all([getDashboard({ mode, now }), getToday({ mode, now })]);
  return { ...data, today };
}

export async function getDashboardForShareToken(token: string): Promise<DashboardData> {
  await connection();
  const resolved = await resolveShareToken(token);
  if (!resolved) {
    notFound();
  }
  return getDashboard({ mode: "restricted" });
}
