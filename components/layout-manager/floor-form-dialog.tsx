"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createFloorAction, updateFloorAction } from "@/lib/actions/layout";
import type { FloorView } from "@/lib/dto/layout";
import { floorSchema } from "@/lib/validation/layout";
import { useAction } from "@/hooks/use-action";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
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

type FloorFormValues = z.infer<typeof floorSchema>;

type FloorFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  floor?: FloorView | null;
};

export function FloorFormDialog({ open, onOpenChange, mode, floor }: FloorFormDialogProps) {
  const form = useForm<FloorFormValues>({
    resolver: zodResolver(floorSchema),
    defaultValues: { name: "", level: 1 },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      mode === "edit" && floor ? { name: floor.name, level: floor.level } : { name: "", level: 1 },
    );
  }, [open, mode, floor, form]);

  const create = useAction(createFloorAction, {
    form: form as never,
    successMessage: (data) => `Created floor ${data.name}`,
    onSuccess: () => onOpenChange(false),
  });
  const update = useAction(updateFloorAction, {
    form: form as never,
    successMessage: (data) => `Updated floor ${data.name}`,
    onSuccess: () => onOpenChange(false),
  });

  const pending = create.isPending || update.isPending;

  function onSubmit(values: FloorFormValues) {
    if (mode === "create") {
      void create.run(values);
      return;
    }
    if (!floor) return;
    void update.run({ id: floor.id, ...values });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={mode === "create" ? "Add floor" : "Edit floor"}
      description={
        mode === "create"
          ? "Add a floor, then add rooms to it."
          : "Update this floor's name or level."
      }
      footer={
        <Button type="submit" form="floor-form" disabled={pending} data-testid="floor-form-submit">
          {pending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          {mode === "create" ? "Add floor" : "Save changes"}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="floor-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} autoComplete="off" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Level</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    value={field.value}
                    onChange={(event) => field.onChange(Number(event.target.value))}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                </FormControl>
                <FormDescription>
                  Level is used for ordering and room numbering, e.g. 1 for the first floor.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
