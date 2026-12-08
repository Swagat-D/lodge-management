"use client";

import type { DashboardData } from "@/lib/dto/dashboard";
import type { DashboardHomeData } from "@/lib/queries/onboarding";
import { SetupChecklist } from "@/components/onboarding/setup-checklist";
import { RoomGridInteractive } from "@/components/rooms/room-grid-interactive";
import { Page } from "@/components/shell/page";

type DashboardHomeProps = {
  data: DashboardHomeData;
  board: DashboardData | null;
};

export function DashboardHome({ data, board }: DashboardHomeProps) {
  const { user, settings, setup, roomCount } = data;
  const isStaff = user.role === "STAFF";
  const canManageSetup = user.role === "SUPER_ADMIN" || user.role === "ADMIN";

  if (isStaff && roomCount === 0) {
    return (
      <Page title="Dashboard" largeTitle lodgeName={settings.lodgeName}>
        <p className="text-muted-foreground text-sm md:text-base">
          Your lodge isn&apos;t set up yet. Ask an admin to add rooms.
        </p>
      </Page>
    );
  }

  if (canManageSetup && roomCount === 0) {
    return (
      <Page title="Dashboard" largeTitle lodgeName={settings.lodgeName}>
        <SetupChecklist setup={setup} roomCount={roomCount} />
      </Page>
    );
  }

  return (
    <Page title="Dashboard" largeTitle lodgeName={settings.lodgeName}>
      {canManageSetup ? (
        <SetupChecklist setup={setup} roomCount={roomCount} className="mb-4 md:mb-6" />
      ) : null}
      {board ? <RoomGridInteractive data={board} checkoutTime={settings.checkoutTime} /> : null}
    </Page>
  );
}
