import { Suspense } from "react";
import { getSettingsPageData } from "@/lib/queries/settings";
import { LodgeSettingsForm } from "@/components/settings/lodge-settings-form";
import { ShareLinksCard } from "@/components/settings/share-links-card";
import { Skeleton } from "@/components/ui/skeleton";

async function SettingsContent() {
  const data = await getSettingsPageData();
  return (
    <LodgeSettingsForm
      settings={data.settings}
      shareCard={
        data.canManageShare ? (
          <ShareLinksCard links={data.shareLinks} timezone={data.settings.timezone} />
        ) : null
      }
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-4 h-64 w-full max-w-2xl" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
