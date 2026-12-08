"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { bulkCreateRoomsAction } from "@/lib/actions/layout";
import type { FloorView } from "@/lib/dto/layout";
import { ROOM_TYPES } from "@/lib/types";
import { generateRoomNumbers } from "@/lib/utils/room-numbers";
import { objectIdSchema } from "@/lib/validation/layout";
import { useAction } from "@/hooks/use-action";
import { CAPACITY_BY_TYPE, roomTypeLabel } from "@/components/layout-manager/layout-helpers";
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
import { cn } from "@/lib/utils";

const bulkFormSchema = z
  .object({
    floorId: objectIdSchema,
    prefix: z.string().max(5).optional(),
    start: z.number().int().min(0).max(9999),
    end: z.number().int().min(0).max(9999),
    padTo: z.enum(["none", "2", "3", "4"]),
    type: z.enum(ROOM_TYPES),
    capacity: z.number().int().min(1).max(20),
  })
  .superRefine((value, ctx) => {
    if (value.end < value.start) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "End must be greater than or equal to start",
      });
    }
    if (value.end - value.start + 1 > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "You can add up to 100 rooms at a time",
      });
    }
  });

type BulkFormValues = z.infer<typeof bulkFormSchema>;

type BulkRoomsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  floor: FloorView | null;
  existingNumbers: string[];
};

export function BulkRoomsDialog({
  open,
  onOpenChange,
  floor,
  existingNumbers,
}: BulkRoomsDialogProps) {
  const existing = useMemo(
    () => new Set(existingNumbers.map((n) => n.trim().toUpperCase())),
    [existingNumbers],
  );

  const form = useForm<BulkFormValues>({
    resolver: zodResolver(bulkFormSchema),
    defaultValues: {
      floorId: floor?.id ?? "",
      prefix: "",
      start: 101,
      end: 110,
      padTo: "none",
      type: "DOUBLE",
      capacity: 2,
    },
  });

  useEffect(() => {
    if (!open || !floor) return;
    const base = floor.level * 100 + 1;
    form.reset({
      floorId: floor.id,
      prefix: "",
      start: base,
      end: base + 5,
      padTo: "none",
      type: "DOUBLE",
      capacity: 2,
    });
  }, [open, floor, form]);

  const watched = useWatch({ control: form.control });
  const preview = useMemo(() => {
    const start = Number(watched.start);
    const end = Number(watched.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start + 1 > 100) {
      return [] as string[];
    }
    const padTo = watched.padTo === "none" ? 0 : Number(watched.padTo);
    return generateRoomNumbers({
      prefix: watched.prefix ?? "",
      start,
      end,
      padTo,
    }).map((n) => n.toUpperCase());
  }, [watched.end, watched.padTo, watched.prefix, watched.start]);

  const conflicts = preview.filter((n) => existing.has(n));
  const fresh = preview.filter((n) => !existing.has(n));
  const hasConflicts = conflicts.length > 0;
  const nothingToAdd = preview.length > 0 && fresh.length === 0;

  const { run, isPending } = useAction(bulkCreateRoomsAction, {
    form: form as never,
    successMessage: (data) =>
      `Added ${data.created} ${data.created === 1 ? "room" : "rooms"} to ${floor?.name ?? "floor"}${
        data.skipped.length > 0 ? ` · skipped ${data.skipped.join(", ")} (already exist)` : ""
      }`,
    onSuccess: () => onOpenChange(false),
  });

  function onSubmit(values: BulkFormValues) {
    if (nothingToAdd || !floor) return;
    void run({
      floorId: values.floorId,
      prefix: values.prefix ?? "",
      start: values.start,
      end: values.end,
      padTo: values.padTo === "none" ? undefined : Number(values.padTo),
      type: values.type,
      capacity: values.capacity,
      skipExisting: hasConflicts,
    });
  }

  const previewText =
    preview.length === 0
      ? "Enter a valid From and To range."
      : nothingToAdd
        ? "All of these rooms already exist."
        : `Will create ${fresh.length} ${fresh.length === 1 ? "room" : "rooms"}: ${fresh
            .slice(0, 3)
            .join(", ")}${fresh.length > 3 ? ` … ${fresh[fresh.length - 1]}` : ""}`;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add multiple rooms"
      footer={
        <Button
          type="submit"
          form="bulk-rooms-form"
          disabled={isPending || nothingToAdd || preview.length === 0}
          data-testid="bulk-rooms-submit"
          className="w-full md:w-auto"
        >
          {isPending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          {fresh.length > 0
            ? `Add ${fresh.length} ${fresh.length === 1 ? "room" : "rooms"}`
            : "Add rooms"}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="bulk-rooms-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            control={form.control}
            name="prefix"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Prefix</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} placeholder="Optional" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="start"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>From</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      value={field.value}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      data-testid="bulk-from"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="end"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      value={field.value}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      data-testid="bulk-to"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="padTo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Zero-pad</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    if (value) field.onChange(value);
                  }}
                >
                  <FormControl>
                    <SelectTrigger className="w-full" data-testid="bulk-pad">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="2">2 digits</SelectItem>
                    <SelectItem value="3">3 digits</SelectItem>
                    <SelectItem value="4">4 digits</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    if (!value) return;
                    const type = value as BulkFormValues["type"];
                    field.onChange(type);
                    form.setValue("capacity", CAPACITY_BY_TYPE[type]);
                  }}
                >
                  <FormControl>
                    <SelectTrigger className="w-full" data-testid="bulk-type">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ROOM_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {roomTypeLabel(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="capacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Capacity</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    value={field.value}
                    onChange={(event) => field.onChange(Number(event.target.value))}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                    data-testid="bulk-capacity"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div
            className="border-border bg-muted/40 space-y-2 rounded-xl border p-3"
            data-testid="bulk-preview"
          >
            <p className="text-sm font-medium">{previewText}</p>
            {preview.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {preview.map((number) => {
                  const conflict = existing.has(number);
                  return (
                    <span
                      key={number}
                      className={cn(
                        "font-display inline-flex items-center rounded-md border px-2 py-0.5 text-xs",
                        conflict
                          ? "border-border text-muted-foreground border-dashed bg-transparent line-through"
                          : "border-border bg-background text-foreground",
                      )}
                    >
                      {number}
                      {conflict ? (
                        <span className="sr-only"> (already exists, skipped)</span>
                      ) : null}
                    </span>
                  );
                })}
              </div>
            ) : null}
            {hasConflicts ? (
              <p className="text-muted-foreground text-sm" data-testid="bulk-conflicts">
                Already exists: {conflicts.join(", ")}
                {nothingToAdd ? "" : " — these will be skipped."}
              </p>
            ) : null}
          </div>
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
