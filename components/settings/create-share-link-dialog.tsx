"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { createShareLinkAction } from "@/lib/actions/share";
import { createShareLinkSchema, type CreateShareLinkInput } from "@/lib/validation/share";
import { useAction } from "@/hooks/use-action";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { ShareLinkReveal } from "@/components/settings/share-link-reveal";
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

export function CreateShareLinkDialog({ open, onOpenChange }: CreateShareLinkDialogProps) {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedState | null>(null);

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

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={created ? "Link created" : "Create share link"}
      description={
        created
          ? "You can find this link and its QR code again any time under Share links."
          : "Anyone with the link can see live room availability. Guest details are never shown."
      }
      footer={
        created ? null : (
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
        <ShareLinkReveal url={created.url} />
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
