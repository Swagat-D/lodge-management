import { Suspense } from "react";
import { getSettingsPageData } from "@/lib/queries/settings";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { ShareLinksCard } from "@/components/settings/share-links-card";
import { Skeleton } from "@/components/ui/skeleton";

type SettingsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function SettingsContent({ searchParams }: SettingsPageProps) {
  const [data, sp] = await Promise.all([getSettingsPageData(), searchParams]);
  const editRaw = Array.isArray(sp.edit) ? sp.edit[0] : sp.edit;
  // ?edit=details or ?edit=time opens that dialog (used by the setup checklist).
  const initialEdit = editRaw === "details" || editRaw === "time" ? editRaw : null;
  return (
    <SettingsScreen
      settings={data.settings}
      generatedAt={new Date().toISOString()}
      initialEdit={initialEdit}
      shareLinks={
        data.canManageShare ? (
          <ShareLinksCard links={data.shareLinks} timezone={data.settings.timezone} />
        ) : null
      }
    />
  );
}

export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-6">
          <Skeleton className="h-8 w-40" />
          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr_1fr]">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      }
    >
      <SettingsContent searchParams={searchParams} />
    </Suspense>
  );
}
