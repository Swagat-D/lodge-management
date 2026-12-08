"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleNotch, Plus, Trash } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { checkInAction } from "@/lib/actions/stays";
import { checkInSchema, guestSchema } from "@/lib/validation/stays";
import { objectIdSchema } from "@/lib/validation/layout";
import { useAction } from "@/hooks/use-action";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  PURPOSE_OPTIONS,
  addNightsFromCheckIn,
  emptyGuest,
  fromDateTimeLocalValue,
  nightsBetween,
  toDateInputValue,
  toDateTimeLocalValue,
  toTimeInputValue,
  combineDateAndCheckoutTime,
} from "@/components/rooms/stay-helpers";
import { GuestFields } from "@/components/rooms/guest-fields";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDateTime } from "@/lib/utils/dates";

const DAY_MS = 24 * 60 * 60 * 1000;

const formSchema = z
  .object({
    roomId: objectIdSchema,
    guests: z.array(guestSchema).min(1).max(20),
    checkInAt: z.date(),
    expectedCheckOutAt: z.date(),
    purpose: z.string().max(200).optional(),
    notes: z.string().max(1000).optional(),
  })
  .superRefine((value, ctx) => {
    const primaryCount = value.guests.filter((guest) => guest.isPrimary).length;
    if (primaryCount !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["guests"],
        message: "Mark exactly one guest as primary",
      });
    }
    if (value.expectedCheckOutAt <= value.checkInAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expectedCheckOutAt"],
        message: "Expected check-out must be after check-in",
      });
    }
    const nowMs = Date.now();
    const checkInMs = value.checkInAt.getTime();
    if (checkInMs < nowMs - 7 * DAY_MS || checkInMs > nowMs + DAY_MS) {
      ctx.addIssue({
        code: "custom",
        path: ["checkInAt"],
        message: "Check-in time must be within the last 7 days",
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

type CheckInDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: string;
  roomNumber: string;
  capacity: number;
  timezone: string;
  checkoutTime: string;
};

const STEPS = ["Guests", "Stay dates", "Review"] as const;

export function CheckInDialog(props: CheckInDialogProps) {
  // Remount when opened so form defaults stay fresh without an effect
  return <CheckInDialogInner key={props.open ? props.roomId : "closed"} {...props} />;
}

function CheckInDialogInner({
  open,
  onOpenChange,
  roomId,
  roomNumber,
  capacity,
  timezone,
  checkoutTime,
}: CheckInDialogProps) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [step, setStep] = useState(0);
  const [expandedGuest, setExpandedGuest] = useState(0);

  const now = useMemo(() => new Date(), []);
  const defaultOut = addNightsFromCheckIn(now, 1, checkoutTime, timezone);

  const form = useForm<FormValues>({
    // guestSchema transforms make input/output diverge; cast keeps RHF happy
    resolver: zodResolver(formSchema) as never,
    defaultValues: {
      roomId,
      guests: [emptyGuest(true)],
      checkInAt: now,
      expectedCheckOutAt: defaultOut,
      purpose: "",
      notes: "",
    },
    mode: "onSubmit",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "guests",
  });

  const { run, isPending } = useAction(checkInAction, {
    form: form as never,
    successMessage: (data) =>
      `Checked in ${data.guests.length} ${data.guests.length === 1 ? "guest" : "guests"} to room ${roomNumber}`,
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  const guests = form.watch("guests");
  const checkInAt = form.watch("checkInAt");
  const expectedCheckOutAt = form.watch("expectedCheckOutAt");
  const primaryIndex = guests?.findIndex((guest) => guest.isPrimary) ?? 0;
  const nightCount = nightsBetween(
    checkInAt instanceof Date ? checkInAt : new Date(checkInAt),
    expectedCheckOutAt instanceof Date ? expectedCheckOutAt : new Date(expectedCheckOutAt),
    timezone,
  );

  function setPrimary(index: number) {
    const current = form.getValues("guests");
    form.setValue(
      "guests",
      current.map((guest, i) => ({ ...guest, isPrimary: i === index })),
      { shouldDirty: true },
    );
  }

  async function goNext() {
    if (step === 0) {
      const valid = await form.trigger(
        fields
          .map((_, i) => [
            `guests.${i}.fullName`,
            `guests.${i}.phone`,
            `guests.${i}.idType`,
            `guests.${i}.idNumber`,
            `guests.${i}.age`,
            `guests.${i}.gender`,
            `guests.${i}.email`,
            `guests.${i}.address`,
            `guests.${i}.isPrimary`,
          ])
          .flat() as never,
      );
      const primaryOk = form.getValues("guests").filter((g) => g.isPrimary).length === 1;
      if (!primaryOk) {
        form.setError("guests", { message: "Mark exactly one guest as primary" });
      }
      if (!valid || !primaryOk) return;
      // Defer so the activating tap cannot land on the next-step footer control
      window.setTimeout(() => setStep(1), 50);
      return;
    }
    if (step === 1) {
      const valid = await form.trigger(["checkInAt", "expectedCheckOutAt", "purpose", "notes"]);
      if (!valid) return;
      window.setTimeout(() => setStep(2), 50);
      return;
    }
  }

  function onSubmit(values: FormValues) {
    const parsed = checkInSchema.parse({
      ...values,
      roomId,
      purpose: values.purpose || undefined,
      notes: values.notes || undefined,
    });
    void run(parsed).then((result) => {
      if (!result.ok && result.error.toLowerCase().includes("already occupied")) {
        onOpenChange(false);
        router.refresh();
      }
    });
  }

  const title =
    isDesktop || step === 0
      ? `Check in · Room ${roomNumber}`
      : `Check in · Room ${roomNumber} · Step ${step + 1} of 3`;

  // Avoid nesting a muted DialogDescription under overlays — stepper is enough
  const dialogDescription = undefined;

  const addGuestDisabled = fields.length >= capacity;

  const footer = (
    <div className="flex w-full gap-2">
      {step > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-12 flex-1"
          data-testid="check-in-back"
          onClick={() => setStep((s) => s - 1)}
        >
          Back
        </Button>
      ) : null}
      {step < 2 ? (
        <Button
          type="button"
          className="min-h-12 flex-[2]"
          data-testid="check-in-next"
          onClick={() => void goNext()}
        >
          Next
        </Button>
      ) : (
        <Button
          type="submit"
          form="check-in-form"
          className="min-h-12 flex-[2]"
          data-testid="check-in-submit"
          disabled={isPending}
        >
          {isPending ? <CircleNotch className="size-4 animate-spin" /> : null}
          Confirm check-in
        </Button>
      )}
    </div>
  );

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={dialogDescription}
      footer={footer}
    >
      <div className="mb-4 space-y-2">
        <div className="text-foreground flex justify-between text-xs">
          {STEPS.map((label, i) => (
            <span key={label} className={i === step ? "font-semibold" : "font-normal"}>
              {i + 1}. {label}
            </span>
          ))}
        </div>
        <Progress
          value={((step + 1) / 3) * 100}
          className="h-1"
          aria-label={`Check-in step ${step + 1} of 3`}
        />
      </div>

      <Form {...form}>
        <form
          id="check-in-form"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          data-testid="check-in-dialog"
        >
          {step === 0 ? (
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="relative">
                  <GuestFields
                    control={form.control}
                    index={index}
                    namePrefix={"guests" as never}
                    showPrimaryRadio
                    primaryValue={String(Math.max(0, primaryIndex))}
                    onPrimaryChange={(value) => setPrimary(Number(value))}
                    collapsible={!isDesktop}
                    defaultExpanded={expandedGuest === index}
                  />
                  {fields.length > 1 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="absolute top-2 right-2 size-11"
                      aria-label={`Remove guest ${index + 1}`}
                      onClick={() => {
                        const wasPrimary = form.getValues(`guests.${index}.isPrimary`);
                        remove(index);
                        if (wasPrimary) setPrimary(0);
                      }}
                    >
                      <Trash className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ))}
              {addGuestDisabled ? (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span className="inline-flex w-full">
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-11 w-full"
                          disabled
                          data-testid="add-guest-row"
                        >
                          <Plus className="size-4" />
                          Add guest
                        </Button>
                      </span>
                    }
                  />
                  <TooltipContent>Room capacity is {capacity}</TooltipContent>
                </Tooltip>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  data-testid="add-guest-row"
                  onClick={() => {
                    const prevType =
                      form.getValues(`guests.${fields.length - 1}.idType`) ?? "AADHAAR";
                    append(emptyGuest(false, prevType));
                    setExpandedGuest(fields.length);
                  }}
                >
                  <Plus className="size-4" />
                  Add guest
                </Button>
              )}
              {form.formState.errors.guests?.message ? (
                <p className="text-destructive text-sm">
                  {String(form.formState.errors.guests.message)}
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="checkInAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Check-in</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        className="h-11 text-base md:text-sm"
                        value={toDateTimeLocalValue(field.value as Date, timezone)}
                        onChange={(event) =>
                          field.onChange(fromDateTimeLocalValue(event.target.value, timezone))
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium" id="expected-checkout-label">
                  Expected check-out
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 7].map((nights) => (
                    <Button
                      key={nights}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      data-testid={`nights-${nights}`}
                      onClick={() => {
                        const checkIn = form.getValues("checkInAt");
                        const base = checkIn instanceof Date ? checkIn : new Date(checkIn);
                        form.setValue(
                          "expectedCheckOutAt",
                          addNightsFromCheckIn(base, nights, checkoutTime, timezone),
                          { shouldValidate: true },
                        );
                      }}
                    >
                      {nights === 7 ? "1 week" : `${nights} ${nights === 1 ? "night" : "nights"}`}
                    </Button>
                  ))}
                </div>
                <FormField
                  control={form.control}
                  name="expectedCheckOutAt"
                  render={({ field }) => (
                    <FormItem>
                      <div className="grid grid-cols-2 gap-2">
                        <FormControl>
                          <Input
                            type="date"
                            aria-label="Expected check-out date"
                            aria-labelledby="expected-checkout-label"
                            className="h-11 text-base md:text-sm"
                            value={toDateInputValue(field.value as Date, timezone)}
                            onChange={(event) => {
                              const time = toTimeInputValue(field.value as Date, timezone);
                              field.onChange(
                                combineDateAndCheckoutTime(
                                  event.target.value,
                                  time || checkoutTime,
                                  timezone,
                                ),
                              );
                            }}
                          />
                        </FormControl>
                        <FormControl>
                          <Input
                            type="time"
                            aria-label="Expected check-out time"
                            className="h-11 text-base md:text-sm"
                            value={toTimeInputValue(field.value as Date, timezone)}
                            onChange={(event) => {
                              const date = toDateInputValue(field.value as Date, timezone);
                              field.onChange(
                                combineDateAndCheckoutTime(date, event.target.value, timezone),
                              );
                            }}
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <p className="text-muted-foreground text-sm tabular-nums">
                  {nightCount} {nightCount === 1 ? "night" : "nights"}
                </p>
              </div>

              <FormField
                control={form.control}
                name="purpose"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purpose</FormLabel>
                    <Select value={field.value ?? ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="data-placeholder:text-foreground h-11 w-full text-base md:text-sm">
                          <SelectValue placeholder="Select purpose" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PURPOSE_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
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
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        rows={3}
                        className="text-base md:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-3 text-sm">
              <p className="font-medium">Guests</p>
              <ul className="space-y-1">
                {guests.map((guest, i) => (
                  <li key={i}>
                    {guest.fullName || "Unnamed"}
                    {guest.isPrimary ? " (primary)" : ""} · {guest.phone}
                  </li>
                ))}
              </ul>
              <p>
                <span className="text-muted-foreground">Check-in: </span>
                {formatDateTime(
                  (checkInAt instanceof Date ? checkInAt : new Date(checkInAt)).toISOString(),
                  timezone,
                )}
              </p>
              <p>
                <span className="text-muted-foreground">Check-out: </span>
                {formatDateTime(
                  (expectedCheckOutAt instanceof Date
                    ? expectedCheckOutAt
                    : new Date(expectedCheckOutAt)
                  ).toISOString(),
                  timezone,
                )}{" "}
                ({nightCount} {nightCount === 1 ? "night" : "nights"})
              </p>
              {form.watch("purpose") ? (
                <p>
                  <span className="text-muted-foreground">Purpose: </span>
                  {form.watch("purpose")}
                </p>
              ) : null}
            </div>
          ) : null}
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
