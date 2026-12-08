import { Suspense } from "react";
import { Hotel } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth/session";

async function LoginContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }
  const params = await searchParams;
  return <LoginForm next={params.next} />;
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="from-primary/15 via-background to-background relative hidden overflow-hidden bg-gradient-to-br lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="bg-primary/20 absolute -top-24 -left-24 size-72 rounded-full blur-3xl" />
        <div className="bg-primary/10 absolute right-10 bottom-10 size-56 rounded-full blur-3xl" />
        <div className="relative space-y-4">
          <div className="bg-primary text-primary-foreground inline-flex size-12 items-center justify-center rounded-xl">
            <Hotel className="size-6" aria-hidden />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight">Lodge Manager</p>
            <p className="text-muted-foreground mt-2 max-w-sm text-sm">
              Rooms, guests and occupancy at a glance.
            </p>
          </div>
        </div>
        <p className="text-muted-foreground relative text-sm">Front desk, simplified.</p>
      </section>

      <section className="flex items-center justify-center p-6 md:p-10">
        <Card className="w-full max-w-md border shadow-xs">
          <CardHeader>
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-40 w-full" />}>
              <LoginContent searchParams={searchParams} />
            </Suspense>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
