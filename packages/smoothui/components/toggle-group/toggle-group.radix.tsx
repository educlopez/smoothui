"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import {
  PRESS_SCALE,
  PRESS_TRANSITION,
  SPRING_SNAPPY,
} from "../../lib/animation";

export type ToggleGroupRootProps = Omit<
  ComponentProps<typeof ToggleGroupPrimitive.Root>,
  "type" | "value" | "defaultValue" | "onValueChange"
> & {
  className?: string;
  children?: ReactNode;
  /**
   * When `"single"`, only one item can be pressed.
   * When `"multiple"`, many items can be pressed.
   */
  type?: "single" | "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (groupValue: string[]) => void;
};

export interface ToggleGroupItemProps {
  "aria-label"?: string;
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
  value: string;
}

/** Convenience alias for AutoTypeTable */
export type ToggleGroupProps = ToggleGroupRootProps;

type RadixRootProps = ComponentProps<typeof ToggleGroupPrimitive.Root>;

/**
 * SmoothUI Toggle Group — Radix twin.
 * Same public props as the Base UI twin (`type` + string[] value).
 *
 * Items are styled directly on `ToggleGroup.Item`, which renders a Motion
 * button through `asChild` so `role`, `aria-pressed` / `data-state`, and
 * keyboard roving focus stay on the focusable control while it gets the same
 * press feedback as the Base twin.
 */
const ToggleGroupRoot = ({
  className,
  children,
  type = "single",
  value,
  defaultValue,
  onValueChange,
  ...props
}: ToggleGroupRootProps) => {
  if (type === "multiple") {
    return (
      <ToggleGroupPrimitive.Root
        className={cn(
          "inline-flex items-center justify-center gap-0.5 rounded-lg bg-foreground/10 p-1",
          "data-[orientation=vertical]:flex-col",
          className,
        )}
        data-slot="toggle-group"
        defaultValue={defaultValue as string[] | undefined}
        onValueChange={(next) => {
          (onValueChange as ((groupValue: string[]) => void) | undefined)?.(
            next,
          );
        }}
        type="multiple"
        value={value as string[] | undefined}
        {...(props as Omit<
          RadixRootProps,
          "type" | "value" | "defaultValue" | "onValueChange"
        >)}
      >
        {children}
      </ToggleGroupPrimitive.Root>
    );
  }

  const singleValue = value?.[0];
  const singleDefault = defaultValue?.[0];

  return (
    <ToggleGroupPrimitive.Root
      className={cn(
        "inline-flex items-center justify-center gap-0.5 rounded-lg bg-foreground/10 p-1",
        "data-[orientation=vertical]:flex-col",
        className,
      )}
      data-slot="toggle-group"
      defaultValue={singleDefault}
      onValueChange={(next) => {
        (onValueChange as ((groupValue: string[]) => void) | undefined)?.(
          next ? [next] : [],
        );
      }}
      type="single"
      value={singleValue}
      {...(props as Omit<
        RadixRootProps,
        "type" | "value" | "defaultValue" | "onValueChange"
      >)}
    >
      {children}
    </ToggleGroupPrimitive.Root>
  );
};

const MotionButton = motion.button;

const ToggleGroupItem = ({
  className,
  children,
  value,
  disabled,
  "aria-label": ariaLabel,
}: ToggleGroupItemProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <ToggleGroupPrimitive.Item
      aria-label={ariaLabel}
      asChild
      className={cn(
        "relative inline-flex h-[calc(var(--sui-control)-0.5rem)] shrink-0 select-none items-center justify-center gap-2 rounded-md border border-transparent px-2.5 font-medium text-sm outline-none",
        "pointer-coarse:after:-translate-1/2 pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-full pointer-coarse:after:min-h-10 pointer-coarse:after:min-w-10 pointer-coarse:after:content-['']",
        "bg-transparent text-muted-foreground shadow-none",
        "state-transition focus-ring hover:bg-muted/80",
        "data-[state=on]:border-border data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm dark:data-[state=on]:bg-foreground/15",
        "disabled:pointer-events-none disabled:border-foreground/25 disabled:bg-foreground/10 disabled:text-muted-foreground",
        className,
      )}
      data-slot="toggle-group-item"
      disabled={disabled}
      value={value}
    >
      <MotionButton
        transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
        type="button"
        whileTap={
          shouldReduceMotion
            ? undefined
            : { scale: PRESS_SCALE, transition: PRESS_TRANSITION }
        }
      >
        {children}
      </MotionButton>
    </ToggleGroupPrimitive.Item>
  );
};

export { ToggleGroupItem, ToggleGroupRoot };

export default ToggleGroupRoot;
