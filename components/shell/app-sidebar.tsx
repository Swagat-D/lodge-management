"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Hotel } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import type { NavItem } from "@/components/shell/nav-config";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import type { Role } from "@/lib/types";

type AppSidebarProps = {
  lodgeName: string;
  groups: { label: string; items: NavItem[] }[];
  name: string;
  role: Role;
  className?: string;
};

export function AppSidebar({ lodgeName, groups, name, role, className }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar data-testid="app-sidebar" collapsible="icon" className={className}>
      <SidebarHeader className="border-border border-b">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Hotel className="size-4" aria-hidden />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold tracking-tight">{lodgeName}</p>
            <p className="text-sidebar-foreground truncate text-xs">Lodge Manager</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <div className="text-sidebar-foreground flex h-8 shrink-0 items-center px-2 text-xs font-medium">
              {group.label}
            </div>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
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
                        <Icon className="size-4" />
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
      <SidebarFooter className="border-border border-t">
        <UserMenu name={name} role={role} compact />
      </SidebarFooter>
    </Sidebar>
  );
}
