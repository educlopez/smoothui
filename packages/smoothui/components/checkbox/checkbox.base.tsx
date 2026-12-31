"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useState } from "react";
import { SPRING_DEFAULT } from "../../lib/animation";

interface CheckboxOwnProps {
  /** Accessible name, for checkboxes without a visible `<label>` */
  "aria-label"?: string;
  /** ID of the element labelling the checkbox */
  "aria-labelledby"?: string;
  /** Whether the checkbox is checked (controlled). Omit for uncontrolled use. */
  checked?: boolean;
  /** Optional CSS class */
  className?: string;
  /** Initial checked state when uncontrolled */
  defaultChecked?: boolean;
  /** Whether the checkbox is disabled */
  disabled?: boolean;
  /** ID for label association */
  id?: string;
  /** Whether the checkbox is in an indeterminate state */
  indeterminate?: boolean;
  /** Name attribute for form submission */
  name?: string;
  /** Callback when the checked state changes */
  onCheckedChange?: (checked: boolean) => void;
  /** Whether the checkbox is required */
  required?: boolean;
  /** Value attribute for form submission */
  value?: string;
}

/**
 * Native `<button>` attributes forwarded to the control: `ref`, `aria-*`,
 * `data-*`, `onBlur`, `onFocus` and the rest, so form libraries and error
 * wiring (`aria-describedby`, `aria-invalid`) reach the element.
 */
type CheckboxNativeProps = Omit<
  ComponentPropsWithRef<"button">,
  keyof CheckboxOwnProps | "children" | "defaultValue" | "onChange" | "type"
>;

export type CheckboxProps = CheckboxOwnProps & CheckboxNativeProps;

const CheckmarkPath = motion.path;
const MotionSvg = motion.svg;

/**
 * SmoothUI Checkbox — Base UI twin (default).
 * Same public props as the Radix twin; headless via `@base-ui/react/checkbox`.
 */
export default function Checkbox({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  checked: checkedProp,
  defaultChecked = false,
  indeterminate = false,
  onCheckedChange,
  disabled = false,
  className,
  name,
  value,
  id,
  required,
  ...props
}: CheckboxProps) {
  const shouldReduceMotion = useReducedMotion();
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const checked = checkedProp ?? internalChecked;

  const checkedState = checked ? "checked" : "unchecked";
  const derivedState = indeterminate ? "indeterminate" : checkedState;

  return (
    <CheckboxPrimitive.Root
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      checked={checked}
      className={cn(
        "peer state-transition focus-ring pointer-coarse:after:-translate-1/2 relative size-4 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-foreground/40 bg-background p-0 shadow-xs outline-none pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-(--sui-control) focus-visible:border-transparent disabled:cursor-not-allowed disabled:border-foreground/30 disabled:bg-muted aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-checked:border-foreground data-indeterminate:border-foreground data-checked:bg-foreground data-indeterminate:bg-foreground data-unchecked:bg-background data-checked:text-background data-indeterminate:text-background disabled:data-checked:border-muted-foreground disabled:data-indeterminate:border-muted-foreground disabled:data-checked:bg-muted-foreground disabled:data-indeterminate:bg-muted-foreground dark:data-unchecked:bg-foreground/10 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      data-slot="checkbox"
      disabled={disabled}
      id={id}
      indeterminate={indeterminate}
      name={name}
      nativeButton
      onCheckedChange={(next) => {
        setInternalChecked(next);
        onCheckedChange?.(next);
      }}
      // Native props go on the rendered <button>: Base UI types the root as a
      // span, and merges the render element's props and ref into it.
      render={<button type="button" {...props} />}
      required={required}
      value={value}
    >
      <CheckboxPrimitive.Indicator
        className="grid place-content-center text-current"
        data-slot="checkbox-indicator"
        keepMounted
      >
        <AnimatePresence mode="wait">
          {derivedState === "checked" && (
            <MotionSvg
              animate={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
              }
              className="size-3.5"
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.8 }
              }
              fill="none"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }
              }
              key="check"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              transition={shouldReduceMotion ? { duration: 0 } : SPRING_DEFAULT}
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
            >
              <CheckmarkPath
                animate={shouldReduceMotion ? {} : { pathLength: 1 }}
                d="M20 6L9 17l-5-5"
                initial={shouldReduceMotion ? {} : { pathLength: 0 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { ...SPRING_DEFAULT, delay: 0.05 }
                }
              />
            </MotionSvg>
          )}
          {derivedState === "indeterminate" && (
            <MotionSvg
              animate={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
              }
              className="size-3.5"
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.8 }
              }
              fill="none"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }
              }
              key="indeterminate"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              transition={shouldReduceMotion ? { duration: 0 } : SPRING_DEFAULT}
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
            >
              <CheckmarkPath
                animate={shouldReduceMotion ? {} : { pathLength: 1 }}
                d="M5 12h14"
                initial={shouldReduceMotion ? {} : { pathLength: 0 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { ...SPRING_DEFAULT, delay: 0.05 }
                }
              />
            </MotionSvg>
          )}
        </AnimatePresence>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
