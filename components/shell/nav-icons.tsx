"use client";

import type { Icon } from "@phosphor-icons/react";
import {
  Buildings,
  ChartBar,
  ClockCounterClockwise,
  DotsThreeOutline,
  GearSix,
  SquaresFour,
  UserGear,
  Users,
} from "@phosphor-icons/react";
import type { NavIcon } from "@/components/shell/nav-config";

export const NAV_ICONS: Record<NavIcon, Icon> = {
  dashboard: SquaresFour,
  stays: Users,
  reports: ChartBar,
  layout: Buildings,
  users: UserGear,
  settings: GearSix,
  audit: ClockCounterClockwise,
  more: DotsThreeOutline,
};
