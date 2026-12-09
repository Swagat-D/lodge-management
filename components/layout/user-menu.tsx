"use client";

import { Suspense, useTransition } from "react";
import { SignOut } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { logoutAction } from "@/lib/actions/auth";
import { InstallApp } from "@/components/pwa/install-app";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

type UserMenuProps = {
  name: string;
  email?: string;
  role: Role;
  compact?: boolean;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function UserMenu({ name, email, role, compact = false }: UserMenuProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="user-menu"
        className={cn(
          buttonVariants({ variant: "ghost", size: compact ? "icon" : "default" }),
          !compact && "gap-2 px-2",
        )}
      >
        <Avatar className="size-8 rounded-lg">
          <AvatarFallback className="bg-muted text-foreground rounded-lg text-xs font-medium">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        {compact ? null : (
          <span className="hidden max-w-[10rem] truncate text-left text-sm lg:inline">{name}</span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="space-y-0.5 font-normal">
          <p className="truncate text-sm font-medium">{name}</p>
          {email ? <p className="text-muted-foreground truncate text-xs">{email}</p> : null}
          <p className="text-muted-foreground text-xs">{role.replaceAll("_", " ")}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <Suspense fallback={null}>
          <InstallApp variant="menu" />
        </Suspense>
        <DropdownMenuItem
          variant="destructive"
          data-testid="logout-button"
          onClick={() => {
            startTransition(async () => {
              try {
                await logoutAction();
              } catch {
                // redirect() throws; Next handles navigation
              }
              router.refresh();
            });
          }}
        >
          <SignOut className="size-4" weight="regular" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
