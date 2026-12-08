"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch } from "@phosphor-icons/react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createRoomAction, updateRoomAction } from "@/lib/actions/layout";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { ROOM_TYPES } from "@/lib/types";
import { objectIdSchema } from "@/lib/validation/layout";
import { useAction } from "@/hooks/use-action";
import {
  CAPACITY_BY_TYPE,
  formatAmenitiesInput,
  parseAmenities,
  roomTypeLabel,
} from "@/components/layout-manager/layout-helpers";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const roomFormSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .regex(/^[A-Za-z0-9-]+$/, "Room number may only contain letters, numbers and hyphens"),
  floorId: objectIdSchema,
  type: z.enum(ROOM_TYPES),
  capacity: z.number().int().min(1).max(20),
  amenitiesText: z.string(),
});

type RoomFormValues = z.infer<typeof roomFormSchema>;

type RoomFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  floors: FloorView[];
  defaultFloorId?: string;
  room?: RoomAdminRow | null;
  /** Numbers of the rooms already in the layout, to catch duplicates before saving. */
  existingNumbers?: string[];
};

export function RoomFormDialog({
  open,
  onOpenChange,
  mode,
  floors,
  defaultFloorId,
  room,
  existingNumbers = [],
}: RoomFormDialogProps) {
  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      number: "",
      floorId: defaultFloorId ?? floors[0]?.id ?? "",
      type: "DOUBLE",
      capacity: 2,
      amenitiesText: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && room) {
      form.reset({
        number: room.number,
        floorId: room.floorId,
        type: room.type,
        capacity: room.capacity,
        amenitiesText: formatAmenitiesInput(room.amenities),
      });
      return;
    }
    form.reset({
      number: "",
      floorId: defaultFloorId ?? floors[0]?.id ?? "",
      type: "DOUBLE",
      capacity: 2,
      amenitiesText: "",
    });
  }, [open, mode, room, defaultFloorId, floors, form]);

  const create = useAction(createRoomAction, {
    form: form as never,
    successMessage: (data) => `Created room ${data.number}`,
    onSuccess: () => onOpenChange(false),
  });
  const update = useAction(updateRoomAction, {
    form: form as never,
    successMessage: (data) => `Updated room ${data.number}`,
    onSuccess: () => onOpenChange(false),
  });

  const pending = create.isPending || update.isPending;

  function duplicateMessage(number: string): string | null {
    const wanted = number.trim().toUpperCase();
    if (mode === "edit" && room && room.number.toUpperCase() === wanted) return null;
    return existingNumbers.some((n) => n.trim().toUpperCase() === wanted)
      ? `Room ${wanted} already exists.`
      : null;
  }

  function showServerConflict(result: { ok: boolean; error?: string }) {
    if (!result.ok && result.error && /already exists/i.test(result.error)) {
      form.setError("number", { message: result.error });
    }
  }

  function onSubmit(values: RoomFormValues) {
    const duplicate = duplicateMessage(values.number);
    if (duplicate) {
      form.setError("number", { message: duplicate }, { shouldFocus: true });
      return;
    }
    const amenities = parseAmenities(values.amenitiesText);
    if (mode === "create") {
      void create
        .run({
          number: values.number,
          floorId: values.floorId,
          type: values.type,
          capacity: values.capacity,
          amenities,
        })
        .then(showServerConflict);
      return;
    }
    if (!room) return;
    void update
      .run({
        id: room.id,
        number: values.number,
        floorId: values.floorId,
        type: values.type,
        capacity: values.capacity,
        amenities,
      })
      .then(showServerConflict);
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={mode === "create" ? "Add room" : "Edit room"}
      description={mode === "create" ? "Add one room to a floor." : "Update this room's details."}
      footer={
        <Button type="submit" form="room-form" disabled={pending} data-testid="room-form-submit">
          {pending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          {mode === "create" ? "Add room" : "Save changes"}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="room-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            control={form.control}
            name="number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Number</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="font-display"
                    autoComplete="off"
                    data-testid="room-number"
                    onChange={(event) => {
                      field.onChange(event);
                      const duplicate = duplicateMessage(event.target.value);
                      if (duplicate) form.setError("number", { message: duplicate });
                      else if (form.formState.errors.number) form.clearErrors("number");
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="floorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Floor</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    if (value) field.onChange(value);
                  }}
                >
                  <FormControl>
                    <SelectTrigger className="w-full" data-testid="room-floor-select">
                      <SelectValue placeholder="Select floor" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {floors.map((floor) => (
                      <SelectItem key={floor.id} value={floor.id}>
                        {floor.name}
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
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    if (!value) return;
                    const type = value as RoomFormValues["type"];
                    field.onChange(type);
                    form.setValue("capacity", CAPACITY_BY_TYPE[type]);
                  }}
                >
                  <FormControl>
                    <SelectTrigger className="w-full" data-testid="room-type-select">
                      <SelectValue placeholder="Select type" />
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
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="amenitiesText"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amenities</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="AC, TV, Balcony" autoComplete="off" />
                </FormControl>
                <FormDescription>Comma-separated list.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
