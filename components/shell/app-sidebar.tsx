"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import { LodgeSeal } from "@/components/shell/lodge-seal";
import type { NavItem } from "@/components/shell/nav-config";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import type { Role } from "@/lib/types";

type AppSidebarProps = {
  lodgeName: string;
  groups: { label: string; items: NavItem[] }[];
  name: string;
  email?: string;
  role: Role;
  className?: string;
};

export function AppSidebar({ lodgeName, groups, name, email, role, className }: AppSidebarProps) {
  const pathname = usePathname();

  // Day-to-day pages sit together with no headings; only Setup keeps a label.
  const sections = [
    { label: null, items: groups.filter((g) => g.label !== "Setup").flatMap((g) => g.items) },
    ...groups.filter((g) => g.label === "Setup" && g.items.length > 0),
  ].filter((section) => section.items.length > 0);

  return (
    <Sidebar data-testid="app-sidebar" variant="inset" collapsible="icon" className={className}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/dashboard" prefetch />}
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <LodgeSeal name={lodgeName} />
              <span className="grid min-w-0 leading-tight">
                <span className="font-display truncate text-base font-semibold">{lodgeName}</span>
                <span className="text-muted-foreground truncate text-xs">Lodge Manager</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.label ?? "main"}>
            {section.label ? <SidebarGroupLabel>{section.label}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const Icon = NAV_ICONS[item.icon];
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton
                        render={<Link href={item.href} prefetch />}
                        isActive={active}
                        tooltip={item.title}
                        data-testid={`nav-${item.key === "dashboard" ? "dashboard" : item.key === "layout" ? "layout-manager" : item.key}`}
                      >
                        <Icon className="size-4" weight={active ? "fill" : "regular"} />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu name={name} email={email} role={role} compact />
      </SidebarFooter>
    </Sidebar>
  );
}
