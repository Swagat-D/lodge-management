import Link from "next/link";
import { StatusPage } from "@/components/common/status-page";
import { buttonVariants } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <StatusPage
      stamp="Restricted"
      title="You don't have access to this page"
      description="Your role can't open this page. Ask an admin if you need it."
      action={
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Back to dashboard
        </Link>
      }
    />
  );
}
