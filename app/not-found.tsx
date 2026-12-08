import Link from "next/link";
import { StatusPage } from "@/components/common/status-page";
import { buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <StatusPage
      stamp="No such room"
      title="Page not found"
      description="This address doesn't match any page. It may have moved, or the link was mistyped."
      action={
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Back to dashboard
        </Link>
      }
    />
  );
}
