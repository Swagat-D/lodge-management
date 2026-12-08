"use client";

import { cn } from "@/lib/utils";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils/dates";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { initials, roleChipClass, roleLabel } from "@/components/users/user-helpers";
import { UserRowActions } from "@/components/users/user-row-actions";

type UsersTableProps = {
  users: UserView[];
  actorId: string;
  actorRole: Role;
  onEdit: (user: UserView) => void;
  onResetPassword: (user: UserView) => void;
  onToggleActive: (user: UserView) => void;
};

export function UsersTable({
  users,
  actorId,
  actorRole,
  onEdit,
  onResetPassword,
  onToggleActive,
}: UsersTableProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  if (!isDesktop) return null;

  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Last sign-in</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-paper text-foreground font-display border text-xs font-semibold">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="max-w-48 min-w-0 lg:max-w-xs">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="text-muted-foreground truncate text-xs">{user.email}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={cn("text-[0.625rem] tracking-wide", roleChipClass(user.role))}
                >
                  {roleLabel(user.role)}
                </Badge>
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span
                    className={
                      user.isActive
                        ? "bg-status-available size-2 rounded-full"
                        : "ring-muted-foreground/60 size-2 rounded-full ring-1 ring-inset"
                    }
                    aria-hidden
                  />
                  {user.isActive ? "Active" : "Inactive"}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm tabular-nums">
                {formatRelativeTime(user.lastLoginAt)}
              </TableCell>
              <TableCell>
                <UserRowActions
                  user={user}
                  actorId={actorId}
                  actorRole={actorRole}
                  onEdit={onEdit}
                  onResetPassword={onResetPassword}
                  onToggleActive={onToggleActive}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
