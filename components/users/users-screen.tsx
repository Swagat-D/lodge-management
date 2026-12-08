"use client";

import { useState } from "react";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Page } from "@/components/shell/page";
import { AddUserButton, UsersPageClient } from "@/components/users/users-page-client";

type UsersScreenProps = {
  users: UserView[];
  actorId: string;
  actorRole: Role;
  assignableRoles: Role[];
};

export function UsersScreen({ users, actorId, actorRole, assignableRoles }: UsersScreenProps) {
  const [formOpen, setFormOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const addUser = (
    <AddUserButton onClick={() => setFormOpen(true)} className={isDesktop ? undefined : "w-full"} />
  );

  return (
    <Page
      title="Users"
      description="Manage who can sign in and what they can see."
      back={{ href: "/more" }}
      primaryAction={isDesktop ? addUser : undefined}
      mobilePrimaryAction={isDesktop ? undefined : addUser}
    >
      <UsersPageClient
        users={users}
        actorId={actorId}
        actorRole={actorRole}
        assignableRoles={assignableRoles}
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
      />
    </Page>
  );
}
