"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch, Eye, EyeSlash } from "@phosphor-icons/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { resetPasswordAction } from "@/lib/actions/users";
import type { UserView } from "@/lib/dto/users";
import { passwordSchema } from "@/lib/validation/users";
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

const schema = z.object({
  password: passwordSchema,
});

type ResetPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserView | null;
};

export function ResetPasswordDialog({ open, onOpenChange, user }: ResetPasswordDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      form.reset({ password: "" });
      setFormError(null);
      setShowPassword(false);
    }
    onOpenChange(next);
  }

  function onSubmit(values: z.infer<typeof schema>) {
    if (!user) return;
    setFormError(null);
    startTransition(async () => {
      const result = await resetPasswordAction({ id: user.id, password: values.password });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`Password reset for ${user.name}`);
      handleOpenChange(false);
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Reset password"
      description={user ? `Set a new password for ${user.name}.` : undefined}
      footer={
        <Button
          type="submit"
          form="reset-password-form"
          disabled={pending || !user}
          data-testid="reset-password-submit"
        >
          {pending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          Reset password
        </Button>
      }
    >
      {formError ? <p className="text-destructive text-sm">{formError}</p> : null}
      <Form {...form}>
        <form
          id="reset-password-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>New password</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      {...field}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      className="pr-10"
                    />
                  </FormControl>
                  <button
                    type="button"
                    data-qa-inline
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide characters" : "Show characters"}
                  >
                    {showPassword ? (
                      <EyeSlash className="size-4" weight="regular" />
                    ) : (
                      <Eye className="size-4" weight="regular" />
                    )}
                  </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
