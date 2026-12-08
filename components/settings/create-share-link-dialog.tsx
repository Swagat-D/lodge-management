"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, ShareNetwork } from "@phosphor-icons/react";
import { QRCodeSVG } from "qrcode.react";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { createShareLinkAction } from "@/lib/actions/share";
import { createShareLinkSchema, type CreateShareLinkInput } from "@/lib/validation/share";
import { useAction } from "@/hooks/use-action";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CreateShareLinkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type CreatedState = {
  path: string;
  url: string;
};

function subscribeNever() {
  return () => {};
}

function canShareSnapshot() {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export function CreateShareLinkDialog({ open, onOpenChange }: CreateShareLinkDialogProps) {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedState | null>(null);
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(subscribeNever, canShareSnapshot, () => false);

  const form = useForm<CreateShareLinkInput>({
    resolver: zodResolver(createShareLinkSchema),
    defaultValues: { label: "", expiresInDays: 7 },
  });

  const { run, isPending } = useAction(createShareLinkAction, {
    form,
    successMessage: "Share link created",
    onSuccess: (data) => {
      const url = `${window.location.origin}${data.path}`;
      setCreated({ path: data.path, url });
      router.refresh();
    },
  });

  async function copyUrl() {
    if (!created) return;
    await navigator.clipboard.writeText(created.url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    if (!created || !canNativeShare) return;
    try {
      await navigator.share({ url: created.url, title: "Room availability" });
    } catch {
      // user cancelled
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={created ? "Link created" : "Create share link"}
      description={
        created
          ? "Copy it now. For security, you won't be able to see it again."
          : "Anyone with the link can see live room availability. Guest details are never shown."
      }
      footer={
        created ? (
          <div className="flex w-full flex-col gap-2 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full md:w-auto"
              data-testid="open-share-link"
              onClick={() => window.open(created.url, "_blank", "noopener,noreferrer")}
            >
              Open
            </Button>
            {canNativeShare ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full md:hidden"
                onClick={() => void nativeShare()}
                data-testid="native-share-link"
              >
                <ShareNetwork className="size-4" />
                Share
              </Button>
            ) : null}
            <Button
              type="button"
              className="min-h-11 w-full md:w-auto"
              data-testid="copy-share-link"
              onClick={() => void copyUrl()}
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        ) : (
          <Button
            type="submit"
            form="create-share-link-form"
            className="min-h-11 w-full md:w-auto"
            disabled={isPending}
            data-testid="create-share-link-submit"
          >
            Create link
          </Button>
        )
      }
    >
      {created ? (
        <div className="space-y-4">
          <Input
            readOnly
            value={created.url}
            data-testid="share-link-url"
            className="font-display text-sm"
          />
          <div className="flex justify-center rounded-xl border p-4" data-testid="share-link-qr">
            <QRCodeSVG value={created.url} size={160} />
          </div>
          <p className="text-muted-foreground text-sm">
            Copy it now. For security, you won&apos;t be able to see it again.
          </p>
        </div>
      ) : (
        <Form {...form}>
          <form
            id="create-share-link-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => void run(values))}
          >
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Front desk TV"
                      data-testid="share-link-label"
                      className="h-11"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="expiresInDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expires</FormLabel>
                  <Select
                    value={field.value == null ? "never" : String(field.value)}
                    onValueChange={(value) => {
                      if (value === "never" || value == null) {
                        field.onChange(null);
                        return;
                      }
                      const days = Number(value);
                      if (days === 1 || days === 7 || days === 30 || days === 90) {
                        field.onChange(days);
                      }
                    }}
                  >
                    <FormControl>
                      <SelectTrigger className="h-11" data-testid="share-link-expires">
                        <SelectValue placeholder="Expires" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="never">Never</SelectItem>
                      <SelectItem value="1">1 day</SelectItem>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      )}
    </ResponsiveDialog>
  );
}
