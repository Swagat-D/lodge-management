import { can, type Permission } from "@/lib/auth/permissions";
import type { Role } from "@/lib/types";

export type NavIcon =
  "dashboard" | "stays" | "reports" | "layout" | "users" | "settings" | "audit" | "more";

export type NavItem = {
  key: NavIcon;
  title: string;
  mobileTitle?: string;
  href: string;
  icon: NavIcon;
  permission: Permission;
  ready: boolean;
};

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      {
        key: "dashboard",
        title: "Dashboard",
        mobileTitle: "Home",
        href: "/dashboard",
        icon: "dashboard",
        permission: "dashboard:read",
        ready: true,
      },
    ],
  },
  {
    label: "Front desk",
    items: [
      {
        key: "stays",
        title: "Stays",
        href: "/stays",
        icon: "stays",
        permission: "guest:read",
        ready: true,
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        key: "reports",
        title: "Reports",
        href: "/reports",
        icon: "reports",
        permission: "report:read",
        ready: true,
      },
    ],
  },
  {
    label: "Setup",
    items: [
      {
        key: "layout",
        title: "Layout",
        href: "/layout-manager",
        icon: "layout",
        permission: "layout:manage",
        ready: true,
      },
      {
        key: "users",
        title: "Users",
        href: "/users",
        icon: "users",
        permission: "user:manage",
        ready: true,
      },
      {
        key: "settings",
        title: "Settings",
        href: "/settings",
        icon: "settings",
        permission: "settings:manage",
        ready: true,
      },
      {
        key: "audit",
        title: "Audit log",
        href: "/audit",
        icon: "audit",
        permission: "audit:read",
        ready: false,
      },
    ],
  },
];

const MORE_ITEM: NavItem = {
  key: "more",
  title: "More",
  href: "/more",
  icon: "more",
  permission: "dashboard:read",
  ready: true,
};

function filterItem(role: Role, item: NavItem): boolean {
  return item.ready && can(role, item.permission);
}

export function navForRole(role: Role): {
  groups: { label: string; items: NavItem[] }[];
  tabs: NavItem[];
  moreItems: NavItem[];
  showFab: boolean;
} {
  const groups = NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => filterItem(role, item)),
  })).filter((group) => group.items.length > 0);

  const dashboard = NAV_GROUPS[0]!.items[0]!;
  const stays = NAV_GROUPS[1]!.items[0]!;
  const reports = NAV_GROUPS[2]!.items[0]!;

  const tabs: NavItem[] = [{ ...dashboard, mobileTitle: "Home", ready: true }];

  if (can(role, stays.permission)) {
    tabs.push({ ...stays, ready: true });
  }
  if (can(role, reports.permission)) {
    tabs.push({ ...reports, ready: true });
  }
  tabs.push(MORE_ITEM);

  const moreItems = NAV_GROUPS.find((g) => g.label === "Setup")!.items.filter((item) =>
    filterItem(role, item),
  );

  return {
    groups,
    tabs,
    moreItems,
    showFab: can(role, "stay:write"),
  };
}

export function titleForPath(pathname: string): string {
  const all = [...NAV_GROUPS.flatMap((g) => g.items), MORE_ITEM];
  const match = all.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  if (match) return match.title;
  if (pathname.startsWith("/rooms/")) return "Room";
  return "Lodge Manager";
}

/** Pure helper used by useKeyboardOpen and unit tests. */
export function isKeyboardOpen(vvHeight: number, innerHeight: number): boolean {
  return vvHeight < innerHeight * 0.75;
}

/** Keyboard overlap offset for sticky footers (visualViewport). */
export function stickyBottomOffset(
  innerHeight: number,
  vvHeight: number,
  vvOffsetTop: number,
): number {
  return Math.max(0, innerHeight - vvHeight - vvOffsetTop);
}
