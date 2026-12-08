"use client";

import { CaretDown, CaretUp } from "@phosphor-icons/react";
import { useState } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { GENDERS, ID_TYPES } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type GuestFieldsProps<T extends FieldValues> = {
  control: Control<T>;
  index: number;
  namePrefix: FieldPath<T>;
  showPrimaryRadio?: boolean;
  primaryValue?: string;
  onPrimaryChange?: (value: string) => void;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  className?: string;
};

function idTypeLabel(type: string): string {
  return type
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function GuestFields<T extends FieldValues>({
  control,
  index,
  namePrefix,
  showPrimaryRadio = true,
  primaryValue,
  onPrimaryChange,
  collapsible = false,
  defaultExpanded = true,
  className,
}: GuestFieldsProps<T>) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [moreOpen, setMoreOpen] = useState(false);
  const prefix = `${String(namePrefix)}.${index}`;

  const body = (
    <div className="space-y-3" data-testid={`guest-row-${index}`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          control={control}
          name={`${prefix}.fullName` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  autoComplete="name"
                  className="h-11 text-base md:text-sm"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${prefix}.phone` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="h-11 text-base md:text-sm"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${prefix}.idType` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>ID type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="h-11 w-full text-base md:text-sm">
                    <SelectValue placeholder="Select ID type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ID_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {idTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${prefix}.idNumber` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>ID number</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ""} className="h-11 text-base md:text-sm" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${prefix}.age` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Age</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="numeric"
                  className="h-11 text-base md:text-sm"
                  value={field.value ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value;
                    field.onChange(raw === "" ? undefined : Number(raw));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${prefix}.gender` as FieldPath<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Gender</FormLabel>
              <Select
                value={field.value ?? ""}
                onValueChange={(value) => field.onChange(value || undefined)}
              >
                <FormControl>
                  <SelectTrigger className="data-placeholder:text-foreground h-11 w-full text-base md:text-sm">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {GENDERS.map((gender) => (
                    <SelectItem key={gender} value={gender}>
                      {gender.charAt(0) + gender.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {showPrimaryRadio && onPrimaryChange ? (
        <RadioGroup
          value={primaryValue}
          onValueChange={onPrimaryChange}
          className="flex items-center gap-2"
        >
          <div className="flex min-h-11 items-center gap-2">
            <RadioGroupItem value={String(index)} id={`primary-${index}`} />
            <label htmlFor={`primary-${index}`} className="text-sm">
              Primary guest
            </label>
          </div>
        </RadioGroup>
      ) : null}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="px-0"
        onClick={() => setMoreOpen((value) => !value)}
      >
        {moreOpen ? "Hide details" : "More details"}
        {moreOpen ? <CaretUp className="size-4" /> : <CaretDown className="size-4" />}
      </Button>

      {moreOpen ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={control}
            name={`${prefix}.email` as FieldPath<T>}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    type="email"
                    className="h-11 text-base md:text-sm"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name={`${prefix}.address` as FieldPath<T>}
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    rows={2}
                    className="text-base md:text-sm"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      ) : null}
    </div>
  );

  if (!collapsible) {
    return <div className={cn("rounded-xl border p-4", className)}>{body}</div>;
  }

  return (
    <div className={cn("rounded-xl border", className)}>
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between px-4 py-3 text-left text-sm font-medium"
        onClick={() => setExpanded((value) => !value)}
      >
        <span>
          Guest {index + 1}
          {primaryValue === String(index) ? " · Primary" : ""}
        </span>
        {expanded ? <CaretUp className="size-4" /> : <CaretDown className="size-4" />}
      </button>
      {expanded ? <div className="border-t px-4 py-3">{body}</div> : null}
    </div>
  );
}
