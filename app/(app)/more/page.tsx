import { Suspense } from "react";
import { logoutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth/guards";
import { getSettings } from "@/lib/services/settings";
import { navForRole } from "@/components/shell/nav-config";
import { Page } from "@/components/shell/page";
import { ListCard } from "@/components/shell/list-card";
import { MoreThemeControl } from "@/components/shell/more-theme-control";
import { NAV_ICONS } from "@/components/shell/nav-icons";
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
  const settings = await getSettings();
  const { moreItems } = navForRole(user.role);

  return (
    <Page title="More" lodgeName={settings.lodgeName} back={{ href: "/dashboard" }}>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <ListCard
          title={user.name}
          subtitle={user.email}
          meta={<Badge variant="secondary">{user.role.replaceAll("_", " ")}</Badge>}
          leading={
            <Avatar className="size-10">
              <AvatarFallback className="bg-primary/15 text-primary font-medium">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
          }
        />

        {moreItems.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
              Setup
            </h2>
            <div className="flex flex-col gap-2">
              {moreItems.map((item) => {
                const Icon = NAV_ICONS[item.icon];
                return (
                  <ListCard
                    key={item.key}
                    title={item.title}
                    href={item.href}
                    leading={<Icon className="size-4" />}
                  />
                );
              })}
            </div>
          </section>
        ) : null}

        <section className="space-y-2">
          <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
            App
          </h2>
          <div className="border-border bg-card space-y-3 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">Theme</p>
              <MoreThemeControl />
            </div>
            <ListCard title="Help" href="/more#help" subtitle="FAQ for common front-desk tasks" />
          </div>
        </section>

        <section id="help" className="scroll-mt-24 space-y-2">
          <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
            Help
          </h2>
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
                  Open Reports, choose a date range, then use Export to download CSV or Excel.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        <form action={logoutAction}>
          <button type="submit" className="w-full text-left" data-testid="logout-button">
            <ListCard title="Log out" destructive />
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
