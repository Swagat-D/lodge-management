"use client";

import { ArrowSquareOut, Check, Copy, ShareNetwork } from "@phosphor-icons/react";
import { QRCodeSVG } from "qrcode.react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function subscribeNever() {
  return () => {};
}

function canShareSnapshot() {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

/** A live link's URL, QR code and Copy / Open / Share buttons. */
export function ShareLinkReveal({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(subscribeNever, canShareSnapshot, () => false);

  async function copyUrl() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    try {
      await navigator.share({ url, title: "Room availability" });
    } catch {
      // user cancelled
    }
  }

  return (
    <div className="space-y-3">
      <Input
        readOnly
        value={url}
        aria-label="Share link"
        data-testid="share-link-url"
        className="h-11 text-base md:h-9 md:text-sm"
        onFocus={(event) => event.currentTarget.select()}
      />
      <div
        className="flex justify-center rounded-xl border bg-white p-4"
        data-testid="share-link-qr"
      >
        <QRCodeSVG value={url} size={168} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          className="min-h-11 flex-1 md:min-h-9"
          data-testid="copy-share-link"
          onClick={() => void copyUrl()}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 flex-1 md:min-h-9"
          data-testid="open-share-link"
          onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
        >
          <ArrowSquareOut className="size-4" />
          Open
        </Button>
        {canNativeShare ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 flex-1 md:hidden"
            data-testid="native-share-link"
            onClick={() => void nativeShare()}
          >
            <ShareNetwork className="size-4" />
            Share
          </Button>
        ) : null}
      </div>
    </div>
  );
}
