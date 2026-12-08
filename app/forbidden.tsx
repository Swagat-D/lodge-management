import Link from "next/link";
import { ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={ShieldWarning}
        title="You don't have access to this page"
        description="Ask an admin if you need a different role."
        action={
          <Button render={<Link href="/dashboard" />} variant="outline">
            Back to dashboard
          </Button>
        }
      />
    </main>
  );
}
