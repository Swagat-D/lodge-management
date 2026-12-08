"use client";

import { Plus, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { revokeShareLinkAction } from "@/lib/actions/share";
import type { ShareLinkView } from "@/lib/dto/share";
import { useAction } from "@/hooks/use-action";
import { CreateShareLinkDialog } from "@/components/settings/create-share-link-dialog";
import { SettingsSection } from "@/components/settings/settings-section";
import { ListCard } from "@/components/shell/list-card";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatRelativeTime, formatShortDate } from "@/lib/utils/dates";

type ShareLinksCardProps = {
  links: ShareLinkView[];
  timezone: string;
};

function stateBadge(state: ShareLinkView["state"]) {
  const live = state === "active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs whitespace-nowrap",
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

export function ShareLinksCard({ links, timezone }: ShareLinksCardProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [createNonce, setCreateNonce] = useState(0);
  const [selected, setSelected] = useState<ShareLinkView | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ShareLinkView | null>(null);

  const revoke = useAction(revokeShareLinkAction, {
    successMessage: "Share link revoked",
    onSuccess: () => {
      setRevokeTarget(null);
      setSelected(null);
      router.refresh();
    },
  });

  const createButton = (
    <Button
      type="button"
      variant="outline"
      className="min-h-11 md:min-h-9"
      data-testid="create-share-link"
      onClick={() => {
        setCreateNonce((value) => value + 1);
        setCreateOpen(true);
      }}
    >
      <Plus className="size-4" />
      Create link
    </Button>
  );

  return (
    <>
      <SettingsSection
        data-testid="share-links-card"
        title="Share links"
        description="A live, read-only board of room availability for a lobby screen or staff phone. Guest details are never shown."
        action={createButton}
      >
        <Card className="gap-0 py-0">
          <CardContent className="space-y-4 p-0 max-md:p-3">
            {links.length === 0 ? (
              <p className="text-muted-foreground px-4 py-6 text-sm">
                No links yet. Create one for the lobby screen.
              </p>
            ) : (
              <>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Label</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Last opened</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {links.map((link) => (
                        <TableRow key={link.id} data-testid={`share-link-row-${link.id}`}>
                          <TableCell className="font-medium">{link.label}</TableCell>
                          <TableCell>{stateBadge(link.state)}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {formatDate(link.createdAt, timezone)}
                            <span className="block text-xs">by {link.createdByName}</span>
                          </TableCell>
                          <TableCell>{expiresLabel(link, timezone)}</TableCell>
                          <TableCell>{openedLabel(link)}</TableCell>
                          <TableCell className="text-right">
                            {link.state === "active" ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive min-h-11"
                                data-testid={`revoke-share-link-${link.id}`}
                                onClick={() => setRevokeTarget(link)}
                              >
                                Revoke
                              </Button>
                            ) : (
                              <span className="text-muted-foreground text-sm">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-2 md:hidden">
                  {links.map((link) => (
                    <ListCard
                      key={link.id}
                      title={link.label}
                      meta={stateBadge(link.state)}
                      subtitle={`Expires ${expiresLabel(link, timezone)} · ${
                        link.lastAccessedAt
                          ? `Opened ${formatRelativeTime(link.lastAccessedAt)}`
                          : "Never opened"
                      }`}
                      data-testid={`share-link-card-${link.id}`}
                      onClick={() => setSelected(link)}
                    />
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </SettingsSection>

      {createOpen ? (
        <CreateShareLinkDialog key={createNonce} open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}

      <ResponsiveSheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.label ?? "Share link"}
        description={selected ? `Created by ${selected.createdByName}` : undefined}
        footer={
          selected?.state === "active" ? (
            <Button
              type="button"
              variant="destructive"
              className="min-h-11 w-full"
              data-testid="revoke-share-link-sheet"
              onClick={() => {
                if (selected) setRevokeTarget(selected);
              }}
            >
              <Trash className="size-4" />
              Revoke
            </Button>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-3 text-sm" data-testid="share-link-sheet">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Status</span>
              {stateBadge(selected.state)}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Expires</span>
              <span>{expiresLabel(selected, timezone)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Last opened</span>
              <span>{openedLabel(selected)}</span>
            </div>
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
    </>
  );
}
