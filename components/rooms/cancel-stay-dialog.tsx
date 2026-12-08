"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { cancelStayAction } from "@/lib/actions/stays";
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
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  reason: z.string().trim().min(1, "Enter a reason").max(200),
});

type FormValues = z.infer<typeof schema>;

type CancelStayDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
  roomNumber: string;
};

export function CancelStayDialog({
  open,
  onOpenChange,
  stayId,
  roomNumber,
}: CancelStayDialogProps) {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { reason: "" },
  });

  useEffect(() => {
    if (open) form.reset({ reason: "" });
  }, [open, form]);

  const { run, isPending } = useAction(cancelStayAction, {
    form,
    successMessage: `Cancelled stay in room ${roomNumber}`,
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Cancel stay in room ${roomNumber}?`}
      description="Use this only for mistakes. Cancelled stays don't count in reports."
      footer={
        <Button
          type="submit"
          form="cancel-stay-form"
          variant="destructive"
          disabled={isPending}
          data-testid="cancel-stay-submit"
          className="w-full md:w-auto"
        >
          Cancel stay
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="cancel-stay-form"
          className="space-y-3"
          onSubmit={form.handleSubmit((values) => void run({ stayId, reason: values.reason }))}
          noValidate
        >
          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reason</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} className="text-base md:text-sm" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
