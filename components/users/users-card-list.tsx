"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils/dates";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ListCard } from "@/components/shell/list-card";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  canActorManageUser,
  initials,
  roleChipClass,
  roleLabel,
} from "@/components/users/user-helpers";

type UsersCardListProps = {
  users: UserView[];
  actorId: string;
  actorRole: Role;
  onEdit: (user: UserView) => void;
  onResetPassword: (user: UserView) => void;
  onToggleActive: (user: UserView) => void;
};

export function UsersCardList({
  users,
  actorId,
  actorRole,
  onEdit,
  onResetPassword,
  onToggleActive,
}: UsersCardListProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [selected, setSelected] = useState<UserView | null>(null);

  if (isDesktop) return null;

  return (
    <>
      <div className="flex flex-col gap-2">
        {users.map((user) => (
          <ListCard
            key={user.id}
            title={user.name}
            meta={
              <Badge
                variant="outline"
                className={cn("text-[0.625rem] tracking-wide", roleChipClass(user.role))}
              >
                {roleLabel(user.role)}
              </Badge>
            }
            subtitle={`${user.email} · Last seen ${formatRelativeTime(user.lastLoginAt)}`}
            leading={
              <Avatar className="size-10">
                <AvatarFallback className="bg-paper text-foreground font-display border font-semibold">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
            }
            onClick={() => setSelected(user)}
            data-testid={`user-card-${user.id}`}
          />
        ))}
      </div>

      <ResponsiveSheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.name ?? "User"}
        description={selected?.email}
      >
        {selected ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <Badge
                variant="outline"
                className={cn("text-[0.625rem] tracking-wide", roleChipClass(selected.role))}
              >
                {roleLabel(selected.role)}
              </Badge>
              <span className="text-muted-foreground text-sm">
                {selected.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-muted-foreground text-sm">
              Last seen {formatRelativeTime(selected.lastLoginAt)}
            </p>
            {canActorManageUser(actorRole, actorId, selected) ? (
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const user = selected;
                    setSelected(null);
                    onEdit(user);
                  }}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  data-testid="sheet-reset-password"
                  onClick={() => {
                    const user = selected;
                    setSelected(null);
                    onResetPassword(user);
                  }}
                >
                  Reset password
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive w-full"
                  onClick={() => {
                    const user = selected;
                    setSelected(null);
                    onToggleActive(user);
                  }}
                >
                  {selected.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </ResponsiveSheet>
    </>
  );
}
