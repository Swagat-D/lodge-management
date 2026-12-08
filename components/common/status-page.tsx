import type { ReactNode } from "react";

type StatusPageProps = {
  stamp: string;
  title: string;
  description: string;
  action?: ReactNode;
};

/** Full-screen notice (404, forbidden) in the register language: a rubber stamp, a line, a way back. */
export function StatusPage({ stamp, title, description, action }: StatusPageProps) {
  return (
    <main className="flex min-h-[80dvh] items-center justify-center p-6">
      <div className="flex max-w-sm flex-col items-center text-center">
        <span className="stamp animate-stamp mb-8 px-4 py-2 text-2xl" aria-hidden>
          {stamp}
        </span>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">{description}</p>
        {action ? <div className="mt-6">{action}</div> : null}
      </div>
    </main>
  );
}
