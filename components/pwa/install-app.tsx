"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DownloadSimple } from "@phosphor-icons/react";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { useStandalone } from "@/hooks/use-standalone";
import { IosInstallSheet } from "@/components/pwa/ios-install-sheet";
import { ListCard } from "@/components/shell/list-card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const hasPrompt = "onbeforeinstallprompt" in window;
  return iOS && !hasPrompt;
}

function useIosSafari(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    isIosSafari,
    () => false,
  );
}

type InstallAppProps = {
  variant?: "row" | "menu";
};

export function InstallApp({ variant = "row" }: InstallAppProps) {
  const standalone = useStandalone();
  const { canInstall, promptInstall } = useInstallPrompt();
  const [iosOpen, setIosOpen] = useState(false);
  const iosCapable = useIosSafari();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("source") !== "pwa") return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("source");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [pathname, router, searchParams]);

  if (standalone) return null;

  const showChromium = canInstall;
  const showIos = iosCapable;
  if (!showChromium && !showIos) return null;

  async function onInstall() {
    if (showChromium) {
      await promptInstall();
      return;
    }
    setIosOpen(true);
  }

  const label = showIos && !showChromium ? "Add to Home Screen" : "Install app";

  if (variant === "menu") {
    return (
      <>
        <DropdownMenuItem data-testid="install-app" onClick={() => void onInstall()}>
          <DownloadSimple className="size-4" weight="regular" />
          {label}
        </DropdownMenuItem>
        <IosInstallSheet open={iosOpen} onOpenChange={setIosOpen} />
      </>
    );
  }

  return (
    <>
      <ListCard
        title={label}
        subtitle="Add Lodge to your home screen"
        leading={
          <Image
            src="/icons/icon-192.png"
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-lg"
          />
        }
        onClick={() => void onInstall()}
        data-testid="install-app"
      />
      <IosInstallSheet open={iosOpen} onOpenChange={setIosOpen} />
    </>
  );
}
