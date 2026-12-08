import { Suspense } from "react";
import { getUsersPageData } from "@/lib/queries/users";
import { UsersScreen } from "@/components/users/users-screen";
import { Skeleton } from "@/components/ui/skeleton";

async function UsersContent() {
  const data = await getUsersPageData();
  return (
    <UsersScreen
      users={data.users}
      actorId={data.actor.id}
      actorRole={data.actor.role}
      assignableRoles={data.assignableRoles}
    />
  );
}

export default function UsersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-4 h-10 w-full max-w-sm" />
          <Skeleton className="mt-4 h-64 w-full" />
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
