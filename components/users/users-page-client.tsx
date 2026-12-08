"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateUserAction } from "@/lib/actions/users";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { EmptyState } from "@/components/common/empty-state";
import { PageToolbar } from "@/components/shell/page-toolbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MagnifyingGlassMinus } from "@phosphor-icons/react";
import { segmentItem, segmentTrack } from "@/components/shell/segmented";
import { cn } from "@/lib/utils";
import { ResetPasswordDialog } from "@/components/users/reset-password-dialog";
import { UserFormDialog } from "@/components/users/user-form-dialog";
import { UsersCardList } from "@/components/users/users-card-list";
import { UsersTable } from "@/components/users/users-table";

type RoleFilter = "ALL" | "ADMINS" | "STAFF";

type UsersPageClientProps = {
  users: UserView[];
  actorId: string;
  actorRole: Role;
  assignableRoles: Role[];
  formOpen?: boolean;
  onFormOpenChange?: (open: boolean) => void;
};

export function UsersPageClient({
  users,
  actorId,
  actorRole,
  assignableRoles,
  formOpen: formOpenProp,
  onFormOpenChange,
}: UsersPageClientProps) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [internalFormOpen, setInternalFormOpen] = useState(false);
  const formOpen = formOpenProp ?? internalFormOpen;
  const setFormOpen = onFormOpenChange ?? setInternalFormOpen;
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingUser, setEditingUser] = useState<UserView | null>(null);
  const [resetUser, setResetUser] = useState<UserView | null>(null);
  const [deactivateUser, setDeactivateUser] = useState<UserView | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter === "ADMINS" && user.role === "STAFF") return false;
      if (roleFilter === "STAFF" && user.role !== "STAFF") return false;
      if (!q) return true;
      return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q);
    });
  }, [users, query, roleFilter]);

  function openCreate() {
    setFormMode("create");
    setEditingUser(null);
    setFormOpen(true);
  }

  function openEdit(user: UserView) {
    setFormMode("edit");
    setEditingUser(user);
    setFormOpen(true);
  }

  function handleToggleActive(user: UserView) {
    if (user.isActive) {
      setDeactivateUser(user);
      return;
    }
    startTransition(async () => {
      const result = await updateUserAction({ id: user.id, isActive: true });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Activated ${user.name}`);
    });
  }

  function confirmDeactivate() {
    if (!deactivateUser) return;
    const user = deactivateUser;
    startTransition(async () => {
      const result = await updateUserAction({ id: user.id, isActive: false });
      setDeactivateUser(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Deactivated ${user.name}`);
    });
  }

  return (
    <div className="space-y-4">
      <PageToolbar>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or email"
          data-testid="users-search"
          className="bg-paper h-11 max-w-sm min-w-44 md:h-9"
          aria-label="Search users"
        />
        <div className={cn(segmentTrack, "shrink-0")}>
          {(
            [
              ["ALL", "All"],
              ["ADMINS", "Admins"],
              ["STAFF", "Staff"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={roleFilter === value}
              data-testid={`users-filter-${value.toLowerCase()}`}
              onClick={() => setRoleFilter(value)}
              className={segmentItem(roleFilter === value)}
            >
              {label}
            </button>
          ))}
        </div>
      </PageToolbar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlassMinus}
          title={query.trim() ? `No users match "${query.trim()}"` : "No users yet"}
          description={
            query.trim()
              ? "Try a different name or email."
              : "Add the first person who should sign in."
          }
          action={
            <Button type="button" onClick={openCreate} data-testid="add-user-empty">
              Add user
            </Button>
          }
        />
      ) : (
        <>
          <UsersTable
            users={filtered}
            actorId={actorId}
            actorRole={actorRole}
            onEdit={openEdit}
            onResetPassword={setResetUser}
            onToggleActive={handleToggleActive}
          />
          <UsersCardList
            users={filtered}
            actorId={actorId}
            actorRole={actorRole}
            onEdit={openEdit}
            onResetPassword={setResetUser}
            onToggleActive={handleToggleActive}
          />
        </>
      )}

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        user={editingUser}
        assignableRoles={assignableRoles}
      />

      <ResetPasswordDialog
        open={Boolean(resetUser)}
        onOpenChange={(open) => {
          if (!open) setResetUser(null);
        }}
        user={resetUser}
      />

      <AlertDialog
        open={Boolean(deactivateUser)}
        onOpenChange={(open) => {
          if (!open) setDeactivateUser(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {deactivateUser?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They&apos;ll be signed out and won&apos;t be able to sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={confirmDeactivate}
              data-testid="confirm-deactivate"
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function AddUserButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <Button
      type="button"
      data-primary-action
      data-testid="add-user"
      onClick={onClick}
      className={className}
    >
      Add user
    </Button>
  );
}
