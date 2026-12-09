"use client";

import { Plus, QrCode, Trash } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteShareLinkAction,
  getShareLinkPathAction,
  revokeShareLinkAction,
} from "@/lib/actions/share";
import type { ShareLinkView } from "@/lib/dto/share";
import { useAction } from "@/hooks/use-action";
import { CreateShareLinkDialog } from "@/components/settings/create-share-link-dialog";
import { ShareLinkReveal } from "@/components/settings/share-link-reveal";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatDate, formatRelativeTime, formatShortDate } from "@/lib/utils/dates";

const PAGE_SIZE = 6;

type ShareLinksCardProps = {
  links: ShareLinkView[];
  timezone: string;
};

function StateBadge({ state }: { state: ShareLinkView["state"] }) {
  const live = state === "active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap",
        live ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          live ? "bg-status-available" : "ring-muted-foreground/60 ring-1 ring-inset",
        )}
        aria-hidden
      />
      {live ? "Live" : state === "expired" ? "Expired" : "Revoked"}
    </span>
  );
}

function expiresLabel(link: ShareLinkView, timezone: string): string {
  if (!link.expiresAt) return "Never";
  return formatShortDate(link.expiresAt, timezone);
}

function openedLabel(link: ShareLinkView): string {
  if (!link.lastAccessedAt) return "Never opened";
  return formatRelativeTime(link.lastAccessedAt);
}

type Reveal = { id: string; url: string } | { id: string; error: string } | null;

export function ShareLinksCard({ links, timezone }: ShareLinksCardProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [createNonce, setCreateNonce] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ShareLinkView | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShareLinkView | null>(null);
  const [page, setPage] = useState(1);
  const [reveal, setReveal] = useState<Reveal>(null);

  const selected = links.find((link) => link.id === selectedId) ?? null;
  const totalPages = Math.max(1, Math.ceil(links.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = links.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Fetch the live link's URL when its details open, so it can be copied or scanned again.
  const selectedLiveId = selected?.state === "active" ? selected.id : null;
  useEffect(() => {
    if (!selectedLiveId) return;
    let cancelled = false;
    void getShareLinkPathAction({ id: selectedLiveId }).then((result) => {
      if (cancelled) return;
      setReveal(
        result.ok
          ? { id: selectedLiveId, url: `${window.location.origin}${result.data.path}` }
          : { id: selectedLiveId, error: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [selectedLiveId]);

  const revoke = useAction(revokeShareLinkAction, {
    successMessage: "Share link revoked",
    onSuccess: () => {
      setRevokeTarget(null);
      router.refresh();
    },
  });

  const remove = useAction(deleteShareLinkAction, {
    successMessage: "Share link deleted",
    onSuccess: () => {
      setDeleteTarget(null);
      setSelectedId(null);
      router.refresh();
    },
  });

  const createButton = (
    <Button
      type="button"
      variant="outline"
      className="border-brand/0 bg-brand/10 text-brand hover:bg-brand/15 min-h-11 md:min-h-9"
      data-testid="create-share-link"
      onClick={() => {
        setCreateNonce((value) => value + 1);
        setCreateOpen(true);
      }}
    >
      <Plus className="size-4" />
      New link
    </Button>
  );

  const currentReveal = reveal && selected && reveal.id === selected.id ? reveal : null;

  return (
    <>
      <section
        id="share"
        data-testid="share-links-card"
        className="scroll-mt-20 space-y-3 md:space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold tracking-tight">Share links</h2>
            <p className="text-muted-foreground text-sm text-pretty">
              Read-only room boards for a lobby screen or staff phones. Guest details are never
              shown. Open a link to copy it or show its QR code again.
            </p>
          </div>
          {createButton}
        </div>

        {links.length === 0 ? (
          <div className="text-muted-foreground rounded-2xl border border-dashed px-4 py-8 text-center text-sm">
            No links yet. Create one for the lobby screen.
          </div>
        ) : (
          <>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((link) => {
                const live = link.state === "active";
                return (
                  <li
                    key={link.id}
                    data-testid={`share-link-row-${link.id}`}
                    className={cn(
                      "bg-card relative flex items-start gap-3 rounded-2xl border p-3.5 transition-colors md:p-4",
                      "hover:border-brand/30 focus-within:border-brand/40",
                      !live && "bg-card/60",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-12 shrink-0 place-items-center rounded-xl border",
                        live ? "bg-brand/8 text-brand border-brand/15" : "text-muted-foreground/50",
                      )}
                    >
                      <QrCode className="size-7" weight="duotone" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0 after:rounded-2xl"
                        data-testid={`share-link-open-${link.id}`}
                        onClick={() => setSelectedId(link.id)}
                      >
                        {link.label}
                      </button>
                      <p className="mt-0.5 text-[13px]">
                        <StateBadge state={link.state} />
                        <span className="text-muted-foreground">
                          {" "}
                          · expires {expiresLabel(link, timezone)}
                        </span>
                      </p>
                      <p className="text-muted-foreground text-xs" suppressHydrationWarning>
                        {link.lastAccessedAt ? `Opened ${openedLabel(link)}` : "Never opened"}
                      </p>
                    </div>
                    <div className="relative z-10 -my-1 -mr-1 flex shrink-0 items-center">
                      {live ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive min-h-11 px-2"
                          data-testid={`revoke-share-link-${link.id}`}
                          onClick={() => setRevokeTarget(link)}
                        >
                          Revoke
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive size-11"
                        aria-label={`Delete ${link.label}`}
                        data-testid={`delete-share-link-${link.id}`}
                        onClick={() => setDeleteTarget(link)}
                      >
                        <Trash className="size-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 ? (
              <div
                className="flex items-center justify-between gap-2"
                data-testid="share-links-pagination"
              >
                <p className="text-muted-foreground text-xs tabular-nums md:text-sm">
                  {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, links.length)} of {links.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    disabled={currentPage <= 1}
                    data-testid="share-links-prev"
                    onClick={() => setPage(currentPage - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    disabled={currentPage >= totalPages}
                    data-testid="share-links-next"
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {createOpen ? (
        <CreateShareLinkDialog key={createNonce} open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}

      <ResponsiveSheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        title={selected?.label ?? "Share link"}
        description={
          selected
            ? `Created ${formatDate(selected.createdAt, timezone)} by ${selected.createdByName}`
            : undefined
        }
        footer={
          selected ? (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                className="text-destructive min-h-11 md:min-h-9"
                data-testid="delete-share-link-sheet"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash className="size-4" />
                Delete
              </Button>
              {selected.state === "active" ? (
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive min-h-11 md:min-h-9"
                  data-testid="revoke-share-link-sheet"
                  onClick={() => setRevokeTarget(selected)}
                >
                  Revoke
                </Button>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4 text-sm" data-testid="share-link-sheet">
            <dl className="divide-border divide-y rounded-xl border">
              {[
                ["Status", <StateBadge key="s" state={selected.state} />],
                ["Expires", expiresLabel(selected, timezone)],
                ["Last opened", openedLabel(selected)],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd suppressHydrationWarning>{value}</dd>
                </div>
              ))}
            </dl>

            {selected.state === "active" ? (
              currentReveal === null ? (
                <div className="space-y-3" aria-busy="true">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="mx-auto size-48" />
                </div>
              ) : "url" in currentReveal ? (
                <ShareLinkReveal url={currentReveal.url} />
              ) : (
                <p className="text-muted-foreground rounded-xl border border-dashed p-4">
                  {currentReveal.error}
                </p>
              )
            ) : (
              <p className="text-muted-foreground">
                This link no longer works. Delete it to tidy the list, or create a new one.
              </p>
            )}
          </div>
        ) : null}
      </ResponsiveSheet>

      <AlertDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke share link?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget
                ? `"${revokeTarget.label}" will stop working immediately. Screens using it will see an expired message.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoke.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              data-testid="confirm-revoke-share-link"
              disabled={revoke.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (revokeTarget) void revoke.run({ id: revokeTarget.id });
              }}
            >
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete share link?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.state === "active"
                ? `"${deleteTarget.label}" is live. Deleting it stops it working immediately and removes it from this list. This can't be undone.`
                : deleteTarget
                  ? `"${deleteTarget.label}" will be removed from this list. This can't be undone.`
                  : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              data-testid="confirm-delete-share-link"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) void remove.run({ id: deleteTarget.id });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
