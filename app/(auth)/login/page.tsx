import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

async function LoginContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }
  const params = await searchParams;
  return <LoginForm next={params.next} />;
}

type Tile = { n: string; s: "free" | "in" | "due" | "fix" };

const BOARD: Tile[] = [
  { n: "101", s: "in" },
  { n: "102", s: "free" },
  { n: "103", s: "due" },
  { n: "104", s: "free" },
  { n: "201", s: "free" },
  { n: "202", s: "in" },
  { n: "203", s: "in" },
  { n: "204", s: "fix" },
  { n: "301", s: "free" },
  { n: "302", s: "free" },
  { n: "303", s: "in" },
  { n: "304", s: "free" },
];

const TILE_CLASS: Record<Tile["s"], string> = {
  free: "bg-card",
  in: "bg-[color-mix(in_oklch,var(--status-occupied)_7%,var(--card))]",
  due: "bg-[color-mix(in_oklch,var(--status-due)_9%,var(--card))]",
  fix: "hatch bg-paper border-dashed",
};

const BAR_CLASS: Record<Tile["s"], string> = {
  free: "bg-status-available",
  in: "bg-status-occupied",
  due: "bg-status-due",
  fix: "bg-status-maintenance",
};

/** Decorative miniature of the room board: what the product is, shown, not described. */
function BoardMotif() {
  return (
    <div aria-hidden className="grid w-full max-w-sm grid-cols-4 gap-2 select-none">
      {BOARD.map((tile) => (
        <div
          key={tile.n}
          className={cn(
            "relative flex aspect-[5/4] flex-col justify-between rounded-lg border p-2.5",
            TILE_CLASS[tile.s],
          )}
        >
          <span className="font-display text-base font-semibold tabular-nums">{tile.n}</span>
          <span className={cn("h-1 w-5 rounded-full", BAR_CLASS[tile.s])} />
          {tile.s === "due" ? (
            <span className="stamp absolute -top-2 -right-2 bg-[var(--card)]">Due 11:00</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="bg-paper grid min-h-dvh md:grid-cols-[minmax(0,1fr)_minmax(24rem,36rem)]">
      <section className="hidden flex-col justify-between gap-10 p-10 md:flex lg:p-14">
        <p className="font-display text-lg font-semibold tracking-tight">Lodge Manager</p>
        <div className="space-y-8">
          <BoardMotif />
          <p className="text-muted-foreground max-w-sm text-sm text-pretty">
            Every room on one board: who is in, who leaves today, and what is free to sell.
          </p>
        </div>
        <span className="text-muted-foreground text-xs">Front desk · staff sign-in</span>
      </section>

      <section className="bg-background flex min-h-dvh flex-col px-6 py-10 md:min-h-0 md:justify-center md:border-l md:px-12">
        <div className="mx-auto w-full max-w-sm">
          <p className="font-display mb-10 text-lg font-semibold tracking-tight md:hidden">
            Lodge Manager
          </p>
          <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">
            Sign in
          </h1>
          <p className="text-muted-foreground mt-1 mb-8 text-sm">
            Use the email and password your lodge admin set up for you.
          </p>
          <Suspense fallback={<Skeleton className="h-48 w-full" />}>
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
