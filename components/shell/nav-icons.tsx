import {
  Building2,
  ChartColumn,
  Ellipsis,
  LayoutDashboard,
  ScrollText,
  Settings,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { NavIcon } from "@/components/shell/nav-config";

export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  stays: Users,
  reports: ChartColumn,
  layout: Building2,
  users: UserCog,
  settings: Settings,
  audit: ScrollText,
  more: Ellipsis,
};
