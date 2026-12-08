import { LinkBreak } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";

export default function ShareNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={LinkBreak}
        title="This link is invalid or has expired."
        description="Ask an admin for a new share link."
      />
    </main>
  );
}
