import { Suspense } from "react";
import { logoutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth/guards";
import { InstallApp } from "@/components/pwa/install-app";
import { navForRole } from "@/components/shell/nav-config";
import { Page } from "@/components/shell/page";
import { ListCard, ListGroup } from "@/components/shell/list-card";
import { MoreSetupLinks } from "@/components/shell/more-setup-links";
import { MoreThemeControl } from "@/components/shell/more-theme-control";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

async function MoreContent() {
  const user = await requireUser();
  const { moreItems } = navForRole(user.role);

  return (
    <Page title="More">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <ListCard
          title={user.name}
          subtitle={user.email}
          meta={
            <Badge
              variant="outline"
              className="border-brand/30 text-brand text-[0.625rem] tracking-wide"
            >
              {user.role.replaceAll("_", " ")}
            </Badge>
          }
          leading={
            <Avatar className="size-11">
              <AvatarFallback className="bg-paper text-foreground font-display border font-semibold">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
          }
        />

        <MoreSetupLinks items={moreItems} />

        <ListGroup label="App">
          <Suspense fallback={null}>
            <InstallApp />
          </Suspense>
          <MoreThemeControl />
        </ListGroup>

        <section id="help" className="scroll-mt-24 space-y-1.5">
          <h2 className="text-muted-foreground px-1 text-xs font-medium">Help</h2>
          <div className="border-border bg-card rounded-xl border px-4">
            <Accordion>
              <AccordionItem value="check-in">
                <AccordionTrigger>How do I check in a guest?</AccordionTrigger>
                <AccordionContent>
                  Tap the centre + button, pick an available room, enter guest details, then confirm
                  stay dates.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="check-out">
                <AccordionTrigger>How do I check out?</AccordionTrigger>
                <AccordionContent>
                  Open the room from the dashboard or stays list, then choose Check out and confirm.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="share">
                <AccordionTrigger>What is the share board?</AccordionTrigger>
                <AccordionContent>
                  Admins can create a public link that shows room status without guest personal
                  data.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="export">
                <AccordionTrigger>How do I export reports?</AccordionTrigger>
                <AccordionContent>
                  Open Reports, pick a date range, then use Export to download occupancy, the guest
                  register, or the stay ledger as Excel or CSV.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        <form action={logoutAction}>
          <button
            type="submit"
            className="text-destructive bg-card active:bg-paper min-h-12 w-full rounded-xl border px-4 text-sm font-medium"
            data-testid="logout-button"
          >
            Log out
          </button>
        </form>
      </div>
    </Page>
  );
}

export default function MorePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="mt-4 h-20 w-full" />
        </div>
      }
    >
      <MoreContent />
    </Suspense>
  );
}
