"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { setMaintenanceAction } from "@/lib/actions/layout";
import type { RoomAdminRow } from "@/lib/dto/layout";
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

const maintenanceFormSchema = z.object({
  note: z.string().max(200).optional(),
});

type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;

type MaintenanceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: RoomAdminRow | null;
  turningOn: boolean;
};

export function MaintenanceDialog({ open, onOpenChange, room, turningOn }: MaintenanceDialogProps) {
  const form = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: { note: "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ note: room?.maintenanceNote ?? "" });
  }, [open, room, form]);

  const { run, isPending } = useAction(setMaintenanceAction, {
    form: form as never,
    successMessage: turningOn
      ? `Room ${room?.number ?? ""} marked under maintenance`
      : `Room ${room?.number ?? ""} back in service`,
    onSuccess: () => onOpenChange(false),
  });

  function onSubmit(values: MaintenanceFormValues) {
    if (!room) return;
    void run({
      roomId: room.id,
      isUnderMaintenance: turningOn,
      note: turningOn ? values.note : undefined,
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        turningOn
          ? `Mark room ${room?.number ?? ""} under maintenance?`
          : `Return room ${room?.number ?? ""} to service?`
      }
      description={
        turningOn
          ? "The room will show as under maintenance even if guests are in-house."
          : "The room will leave maintenance status."
      }
      footer={
        <Button
          type="submit"
          form="maintenance-form"
          disabled={isPending}
          data-testid="confirm-maintenance"
        >
          {isPending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          {turningOn ? "Mark under maintenance" : "Back in service"}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="maintenance-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          {turningOn ? (
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      placeholder="Plumbing"
                      data-testid="maintenance-note"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <p className="text-muted-foreground text-sm">No note needed.</p>
          )}
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
