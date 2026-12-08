import Link from "next/link";
import { MagnifyingGlassMinus } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={MagnifyingGlassMinus}
        title="Page not found"
        description="The page you are looking for does not exist."
        action={
          <Button render={<Link href="/dashboard" />} variant="outline">
            Back to dashboard
          </Button>
        }
      />
    </main>
  );
}
