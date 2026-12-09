"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { updateSettingsAction } from "@/lib/actions/settings";
import type { SettingsView } from "@/lib/services/settings";
import { settingsSchema, type SettingsInput } from "@/lib/validation/settings";
import { useAction } from "@/hooks/use-action";
import { TimezoneCombobox } from "@/components/settings/timezone-combobox";
import { ResponsiveOverlay } from "@/components/shell/responsive-overlay";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type SettingsEditSection = "details" | "time";

type SettingsEditDialogProps = {
  section: SettingsEditSection | null;
  settings: SettingsView;
  onOpenChange: (open: boolean) => void;
};

const COPY: Record<SettingsEditSection, { title: string; description: string }> = {
  details: {
    title: "Lodge details",
    description: "Shown on the share board and on exports.",
  },
  time: {
    title: "Day & time",
    description: "The lodge's clock. Due-out stamps and report dates follow it.",
  },
};

function valuesOf(settings: SettingsView): SettingsInput {
  return {
    lodgeName: settings.lodgeName,
    address: settings.address ?? "",
    phone: settings.phone ?? "",
    timezone: settings.timezone,
    checkoutTime: settings.checkoutTime,
  };
}

/** Edits one part of the lodge settings; always saves the whole record. */
export function SettingsEditDialog({ section, settings, onOpenChange }: SettingsEditDialogProps) {
  const router = useRouter();
  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: valuesOf(settings),
  });

  const { run, isPending } = useAction(updateSettingsAction, {
    form,
    successMessage: "Settings saved",
    onSuccess: (data) => {
      form.reset(valuesOf(data));
      onOpenChange(false);
      router.refresh();
    },
  });

  const copy = COPY[section ?? "details"];

  return (
    <ResponsiveOverlay
      open={section !== null}
      onOpenChange={(open) => {
        if (!open) form.reset(valuesOf(settings));
        onOpenChange(open);
      }}
      title={copy.title}
      description={copy.description}
      width="md"
      height="fit"
      footer={
        <Button
          type="submit"
          form="lodge-settings-form"
          variant="brand"
          disabled={isPending}
          data-primary-action
          data-testid="settings-save"
          className="min-h-11 w-full md:min-h-9 md:w-auto"
        >
          {isPending ? <CircleNotch className="size-4 animate-spin" aria-hidden /> : null}
          Save changes
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="lodge-settings-form"
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => void run(values))}
        >
          {section === "details" ? (
            <>
              <FormField
                control={form.control}
                name="lodgeName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lodge name</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        data-testid="settings-lodge-name"
                        autoComplete="organization"
                        className="h-11 text-base md:h-9 md:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        rows={2}
                        data-testid="settings-address"
                        className="text-base md:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        data-testid="settings-phone"
                        inputMode="tel"
                        autoComplete="tel"
                        className="h-11 text-base md:h-9 md:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          ) : (
            <>
              <FormField
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Timezone</FormLabel>
                    <FormControl>
                      <TimezoneCombobox value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormDescription>Where the lodge is. Sets the lodge clock.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="checkoutTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Checkout time</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="time"
                        data-testid="settings-checkout-time"
                        className="h-11 w-full text-base md:h-9 md:text-sm"
                      />
                    </FormControl>
                    <FormDescription>
                      Rooms checking out today show a due-out stamp, and turn late after this time.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
        </form>
      </Form>
    </ResponsiveOverlay>
  );
}
