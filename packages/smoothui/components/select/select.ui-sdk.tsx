"use client";

import { cn } from "@repo/smoothui-utils";
import {
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectList,
  Select as SelectPrimitive,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Check, ChevronDown } from "lucide-react";
import type { SelectOptionProps, SelectProps } from "./select.types";

export type {
  SelectGroupOption,
  SelectOptionProps,
  SelectProps,
} from "./select.types";

function Option({ disabled, label, value }: SelectOptionProps) {
  return (
    <SelectItem
      className="flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 text-sm data-highlighted:bg-muted data-highlighted:text-foreground data-disabled:opacity-50"
      disabled={disabled}
      label={label}
      value={value}
    >
      {label}
      <SelectItemIndicator>
        <Check aria-hidden="true" className="size-4" />
      </SelectItemIndicator>
    </SelectItem>
  );
}

export default function Select({
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  className,
  contentClassName,
  defaultValue,
  disabled,
  form,
  groups,
  name,
  onValueChange,
  options,
  placeholder = "Select an option",
  required,
  size = "default",
  value,
  ...triggerProps
}: SelectProps) {
  const allOptions = groups?.flatMap((group) => group.options) ?? options ?? [];

  return (
    <SelectPrimitive
      defaultValue={defaultValue}
      disabled={disabled}
      form={form}
      itemToLabel={(selected) =>
        allOptions.find((option) => option.value === selected)?.label ??
        selected
      }
      name={name}
      onValueChange={(next) => onValueChange?.(next ?? "")}
      placeholder={placeholder}
      presentation="auto"
      required={required}
      value={value}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        className={cn(
          "state-transition focus-ring inline-flex w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-base text-foreground outline-none hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          size === "sm" ? "min-h-9" : "min-h-11",
          className
        )}
        data-slot="select-trigger"
        render={<button {...triggerProps} type="button" />}
      >
        <SelectValue className="min-w-0 truncate text-left" />
        <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
      </SelectTrigger>
      <SelectContent
        className={cn(
          "group/sheet overlay-surface m-0 w-(--anchor-width) max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-border bg-popover p-1.5 text-popover-foreground outline-none [--list-height:var(--available-height)] data-[presentation=sheet]:flex data-[presentation=sheet]:h-[var(--visual-viewport-height,100dvh)] data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-none data-[presentation=sheet]:flex-col data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:p-3 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-200",
          contentClassName
        )}
        sideOffset={6}
      >
        <SelectList className="max-h-[min(16rem,var(--list-height,16rem))] overflow-y-auto overscroll-contain group-data-[presentation=sheet]/sheet:max-h-none group-data-[presentation=sheet]/sheet:min-h-0 group-data-[presentation=sheet]/sheet:flex-1">
          {groups
            ? groups.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectGroupLabel className="px-3 py-1 font-medium text-muted-foreground text-xs">
                    {group.label}
                  </SelectGroupLabel>
                  {group.options.map((option) => (
                    <Option key={option.value} {...option} />
                  ))}
                </SelectGroup>
              ))
            : allOptions.map((option) => (
                <Option key={option.value} {...option} />
              ))}
        </SelectList>
      </SelectContent>
    </SelectPrimitive>
  );
}
