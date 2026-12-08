"use client";

import { DotsThreeOutline } from "@phosphor-icons/react";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { canActorManageUser } from "@/components/users/user-helpers";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type UserRowActionsProps = {
  user: UserView;
  actorId: string;
  actorRole: Role;
  onEdit: (user: UserView) => void;
  onResetPassword: (user: UserView) => void;
  onToggleActive: (user: UserView) => void;
};

export function UserRowActions({
  user,
  actorId,
  actorRole,
  onEdit,
  onResetPassword,
  onToggleActive,
}: UserRowActionsProps) {
  if (!canActorManageUser(actorRole, actorId, user)) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid={`user-actions-${user.id}`}
        aria-label={`Actions for ${user.name}`}
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
      >
        <DotsThreeOutline className="size-4" weight="regular" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(user)}>Edit</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onResetPassword(user)}>Reset password</DropdownMenuItem>
        <DropdownMenuItem
          variant={user.isActive ? "destructive" : "default"}
          onClick={() => onToggleActive(user)}
        >
          {user.isActive ? "Deactivate" : "Activate"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
