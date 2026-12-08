import { Suspense } from "react";
import { BuildingOffice } from "@phosphor-icons/react/dist/ssr";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <main className="bg-muted flex min-h-dvh items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-lg">
            <BuildingOffice className="size-5" weight="regular" aria-hidden />
          </div>
          <p className="text-lg font-semibold tracking-tight">Lodge Manager</p>
        </div>
        <Card className="border shadow-xs">
          <CardHeader>
            <CardTitle>
              <h1 className="font-heading text-base leading-snug font-medium">Sign in</h1>
            </CardTitle>
            <CardDescription>Enter your email and password</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-40 w-full" />}>
              <LoginContent searchParams={searchParams} />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
