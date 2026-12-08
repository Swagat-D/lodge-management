"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { updateSettingsAction } from "@/lib/actions/settings";
import type { SettingsView } from "@/lib/services/settings";
import { settingsSchema, type SettingsInput } from "@/lib/validation/settings";
import { useAction } from "@/hooks/use-action";
import { TimezoneCombobox } from "@/components/settings/timezone-combobox";
import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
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

type LodgeSettingsFormProps = {
  settings: SettingsView;
  shareCard?: ReactNode;
};

export function LodgeSettingsForm({ settings, shareCard }: LodgeSettingsFormProps) {
  const router = useRouter();
  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      lodgeName: settings.lodgeName,
      address: settings.address ?? "",
      phone: settings.phone ?? "",
      timezone: settings.timezone,
      checkoutTime: settings.checkoutTime,
    },
  });

  const { run, isPending } = useAction(updateSettingsAction, {
    form,
    successMessage: "Settings saved",
    onSuccess: (data) => {
      form.reset({
        lodgeName: data.lodgeName,
        address: data.address ?? "",
        phone: data.phone ?? "",
        timezone: data.timezone,
        checkoutTime: data.checkoutTime,
      });
      router.refresh();
    },
  });

  const dirty = form.formState.isDirty;
  const saveButton = (fullWidth: boolean) => (
    <Button
      type="submit"
      form="lodge-settings-form"
      disabled={!dirty || isPending}
      data-primary-action
      data-testid="settings-save"
      className={fullWidth ? "w-full" : "hidden md:inline-flex"}
    >
      {isPending ? <CircleNotch className="size-4 animate-spin" aria-hidden /> : null}
      Save changes
    </Button>
  );

  return (
    <Page
      title="Settings"
      description="Lodge profile used across the board and reports."
      back={{ href: "/more" }}
      mobilePrimaryAction={saveButton(true)}
    >
      <Form {...form}>
        <form
          id="lodge-settings-form"
          className="w-full max-w-5xl"
          onSubmit={form.handleSubmit((values) => void run(values))}
        >
          <SettingsSection
            title="Lodge profile"
            description="Shown on the share board. Timezone and checkout time drive the due-out stamp."
          >
            <Card className="gap-0 py-0">
              <CardContent className="grid gap-4 py-5 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="lodgeName"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Lodge name</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          data-testid="settings-lodge-name"
                          autoComplete="organization"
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
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          value={field.value ?? ""}
                          rows={2}
                          data-testid="settings-address"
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
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="timezone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Timezone</FormLabel>
                      <FormControl>
                        <TimezoneCombobox value={field.value} onChange={field.onChange} />
                      </FormControl>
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
                          className="w-full"
                        />
                      </FormControl>
                      <FormDescription>Used to decide when a room is due out.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="hidden justify-end gap-3 border-t py-3 md:flex">
                {dirty ? (
                  <span className="text-muted-foreground mr-auto text-xs">Unsaved changes</span>
                ) : null}
                {saveButton(false)}
              </CardFooter>
            </Card>
          </SettingsSection>
        </form>
      </Form>
      {shareCard ? <div className="mt-8 w-full max-w-5xl border-t pt-8">{shareCard}</div> : null}
    </Page>
  );
}
