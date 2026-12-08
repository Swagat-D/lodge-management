"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { addGuestAction, updateGuestAction } from "@/lib/actions/stays";
import type { GuestView } from "@/lib/dto/stays";
import { guestSchema } from "@/lib/validation/stays";
import { useAction } from "@/hooks/use-action";
import { emptyGuest } from "@/components/rooms/stay-helpers";
import { GuestFields } from "@/components/rooms/guest-fields";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { z } from "zod";

const formSchema = z.object({
  guests: z.array(guestSchema).length(1),
});

type FormValues = z.input<typeof formSchema>;

type GuestDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
  mode: "add" | "edit";
  guest?: GuestView | null;
};

export function GuestDialog({ open, onOpenChange, stayId, mode, guest }: GuestDialogProps) {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: { guests: [emptyGuest(true)] },
  });

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && guest) {
      form.reset({
        guests: [
          {
            fullName: guest.fullName,
            phone: guest.phone,
            email: guest.email ?? "",
            gender: guest.gender ?? undefined,
            age: guest.age ?? undefined,
            idType: guest.idType,
            idNumber: guest.idNumber,
            address: guest.address ?? "",
            nationality: guest.nationality ?? "Indian",
            isPrimary: guest.isPrimary,
          },
        ],
      });
    } else {
      form.reset({ guests: [emptyGuest(false)] });
    }
  }, [open, mode, guest, form]);

  const add = useAction(addGuestAction, {
    form: form as never,
    successMessage: "Guest added",
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });
  const update = useAction(updateGuestAction, {
    form: form as never,
    successMessage: "Guest updated",
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  function onSubmit(values: FormValues) {
    const parsed = formSchema.parse(values);
    const g = parsed.guests[0]!;
    if (mode === "add") {
      void add.run({ stayId, guest: g });
    } else if (guest) {
      void update.run({ stayId, guestId: guest.id, guest: g });
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={mode === "add" ? "Add guest" : "Edit guest"}
      footer={
        <Button
          type="submit"
          form="guest-dialog-form"
          disabled={add.isPending || update.isPending}
          data-testid="guest-form-submit"
          className="w-full md:w-auto"
        >
          {mode === "add" ? "Add guest" : "Save changes"}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="guest-dialog-form"
          className="space-y-3"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <GuestFields
            control={form.control}
            index={0}
            namePrefix={"guests" as never}
            showPrimaryRadio
            primaryValue={form.watch("guests.0.isPrimary") ? "0" : ""}
            onPrimaryChange={() => form.setValue("guests.0.isPrimary", true)}
          />
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
