"use client";

import { useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/types";

type UseActionOptions<O, TFieldValues extends FieldValues = FieldValues> = {
  successMessage?: string | ((data: O) => string);
  onSuccess?: (data: O) => void;
  form?: UseFormReturn<TFieldValues>;
};

export function useAction<I, O, TFieldValues extends FieldValues = FieldValues>(
  action: (input: I) => Promise<ActionResult<O>>,
  opts?: UseActionOptions<O, TFieldValues>,
) {
  const [isPending, startTransition] = useTransition();

  function run(input: I): Promise<ActionResult<O>> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const result: ActionResult<O> = {
        ok: false,
        code: "VALIDATION",
        error: "You're offline.",
      };
      toast.error(result.error);
      return Promise.resolve(result);
    }
    return new Promise((resolve) => {
      startTransition(() => {
        void action(input).then((result) => {
          if (result.ok) {
            if (opts?.successMessage) {
              const message =
                typeof opts.successMessage === "function"
                  ? opts.successMessage(result.data)
                  : opts.successMessage;
              toast.success(message);
            }
            opts?.onSuccess?.(result.data);
          } else {
            toast.error(result.error);
            if (result.fieldErrors && opts?.form) {
              for (const [field, messages] of Object.entries(result.fieldErrors)) {
                const message = messages?.[0];
                if (message) {
                  opts.form.setError(field as Path<TFieldValues>, { message });
                }
              }
            }
          }
          resolve(result);
        });
      });
    });
  }

  return { run, isPending };
}
