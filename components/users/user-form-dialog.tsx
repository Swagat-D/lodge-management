"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch, Eye, EyeSlash } from "@phosphor-icons/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { createUserAction, updateUserAction } from "@/lib/actions/users";
import type { UserView } from "@/lib/dto/users";
import type { Role } from "@/lib/types";
import { createUserSchema } from "@/lib/validation/users";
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
import { roleLabel } from "@/components/users/user-helpers";

const editSchema = z.object({
  name: z.string().trim().min(1).max(80),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "STAFF"]),
});

type UserFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  user?: UserView | null;
  assignableRoles: Role[];
};

type CreateValues = z.infer<typeof createUserSchema>;
type EditValues = z.infer<typeof editSchema>;

export function UserFormDialog({
  open,
  onOpenChange,
  mode,
  user,
  assignableRoles,
}: UserFormDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const formKey = `${mode}-${user?.id ?? "new"}-${open ? "open" : "closed"}`;

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      role: assignableRoles[0] ?? "STAFF",
      password: "",
    },
  });

  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: user?.name ?? "",
      role: user?.role ?? "STAFF",
    },
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      setFormError(null);
      setShowPassword(false);
      createForm.reset({
        name: "",
        email: "",
        role: assignableRoles[0] ?? "STAFF",
        password: "",
      });
      editForm.reset({
        name: user?.name ?? "",
        role: user?.role ?? "STAFF",
      });
    }
    onOpenChange(next);
  }

  function submitCreate(values: CreateValues) {
    setFormError(null);
    startTransition(async () => {
      const result = await createUserAction(values);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`Created ${result.data.name}`);
      handleOpenChange(false);
    });
  }

  function submitEdit(values: EditValues) {
    if (!user) return;
    setFormError(null);
    startTransition(async () => {
      const result = await updateUserAction({ id: user.id, ...values });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`Updated ${result.data.name}`);
      handleOpenChange(false);
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={mode === "create" ? "Add user" : "Edit user"}
      description={
        mode === "create"
          ? "Create an account for someone who works at the lodge."
          : "Update this person's name or role."
      }
      footer={
        <Button
          type="submit"
          form={mode === "create" ? "user-create-form" : "user-edit-form"}
          disabled={pending}
          data-testid="user-form-submit"
        >
          {pending ? <CircleNotch className="size-4 animate-spin" weight="regular" /> : null}
          {mode === "create" ? "Create user" : "Save changes"}
        </Button>
      }
    >
      {formError ? <p className="text-destructive text-sm">{formError}</p> : null}

      {mode === "create" ? (
        <Form {...createForm} key={formKey}>
          <form
            id="user-create-form"
            className="space-y-4"
            onSubmit={createForm.handleSubmit(submitCreate)}
            noValidate
          >
            <FormField
              control={createForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete="name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={createForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input {...field} type="email" autoComplete="email" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={createForm.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) field.onChange(value as Role);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="user-role-select" className="w-full">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {assignableRoles.map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabel(role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {assignableRoles.length === 1 && assignableRoles[0] === "STAFF" ? (
                    <FormDescription>
                      Staff can see room availability but not guest details.
                    </FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={createForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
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
      ) : (
        <Form {...editForm} key={formKey}>
          <form
            id="user-edit-form"
            className="space-y-4"
            onSubmit={editForm.handleSubmit(submitEdit)}
            noValidate
          >
            <FormField
              control={editForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete="name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={editForm.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) field.onChange(value as Role);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="user-role-select" className="w-full">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {assignableRoles.map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabel(role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {assignableRoles.length === 1 && assignableRoles[0] === "STAFF" ? (
                    <FormDescription>
                      Staff can see room availability but not guest details.
                    </FormDescription>
                  ) : null}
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
