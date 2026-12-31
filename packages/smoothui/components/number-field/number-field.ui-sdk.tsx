"use client";

import { cn } from "@repo/smoothui-utils";
import {
  NumberInputDecrement as NumberFieldPrimitiveDecrement,
  NumberInputGroup as NumberFieldPrimitiveGroup,
  NumberInputIncrement as NumberFieldPrimitiveIncrement,
  NumberInputControl as NumberFieldPrimitiveInput,
  NumberInput as NumberFieldPrimitiveRoot,
  NumberInputScrubArea as NumberFieldPrimitiveScrubArea,
} from "@ui-sdk/react/number-input";
import type {
  ComponentProps,
  ComponentPropsWithRef,
  ReactNode,
  SVGProps,
} from "react";
import { useId } from "react";

interface NumberFieldOwnProps {
  /** Accessible name when there is no visible `label` */
  "aria-label"?: string;
  /** Optional CSS class for the root */
  className?: string;
  /** Uncontrolled initial value */
  defaultValue?: number;
  /** Disable the field */
  disabled?: boolean;
  /** Visible label (also enables scrub on the label) */
  label?: string;
  /** Maximum value */
  max?: number;
  /** Minimum value */
  min?: number;
  /** Form name */
  name?: string;
  /** Called when the numeric value changes */
  onValueChange?: (value: number | null) => void;
  /** Step increment */
  step?: number;
  /** Controlled value */
  value?: number | null;
}

export type NumberFieldProps = NumberFieldOwnProps &
  Omit<
    ComponentPropsWithRef<"input">,
    keyof NumberFieldOwnProps | "children" | "onChange" | "type"
  >;

export type NumberFieldRootProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveRoot>,
  "className"
> & { className?: string };
export type NumberFieldGroupProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveGroup>,
  "className"
> & { className?: string };
export type NumberFieldInputProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveInput>,
  "className"
> & { className?: string };
export type NumberFieldIncrementProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveIncrement>,
  "className"
> & { className?: string; children?: ReactNode };
export type NumberFieldDecrementProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveDecrement>,
  "className"
> & { className?: string; children?: ReactNode };
export type NumberFieldScrubAreaProps = Omit<
  ComponentProps<typeof NumberFieldPrimitiveScrubArea>,
  "className"
> & { className?: string };

const STEPPER_CLASS =
  "flex h-full w-(--sui-control) shrink-0 items-center justify-center border border-input bg-card text-foreground outline-none state-transition hover:bg-muted focus-visible:z-10 focus-ring disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50";

const INPUT_CLASS =
  "h-full w-[7ch] min-w-0 border border-input bg-card px-2 text-center font-medium text-base md:pointer-fine:text-sm tabular-nums outline-none state-transition focus-visible:z-10 focus-visible:border-transparent focus-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

const MinusIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    fill="none"
    height="14"
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth="2"
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="14"
    {...props}
  >
    <path d="M3 8h10" />
  </svg>
);

const PlusIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    fill="none"
    height="14"
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth="2"
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="14"
    {...props}
  >
    <path d="M8 3v10M3 8h10" />
  </svg>
);

export const NumberFieldRoot = ({
  className,
  ...props
}: NumberFieldRootProps) => (
  <NumberFieldPrimitiveRoot
    className={cn("flex flex-col items-start gap-1.5", className)}
    data-slot="number-field"
    {...props}
  />
);

export const NumberFieldGroup = ({
  className,
  ...props
}: NumberFieldGroupProps) => (
  <NumberFieldPrimitiveGroup
    className={cn(
      "flex h-(--sui-control) items-stretch rounded-md shadow-xs",
      className,
    )}
    data-slot="number-field-group"
    {...props}
  />
);

export const NumberFieldInput = ({
  className,
  ...props
}: NumberFieldInputProps) => (
  <NumberFieldPrimitiveInput
    className={cn(INPUT_CLASS, className)}
    data-slot="number-field-input"
    {...props}
  />
);

export const NumberFieldDecrement = ({
  children,
  className,
  ...props
}: NumberFieldDecrementProps) => (
  <NumberFieldPrimitiveDecrement
    aria-label="Decrement"
    className={cn(STEPPER_CLASS, "rounded-l-md border-r-0", className)}
    data-slot="number-field-decrement"
    {...props}
  >
    {children ?? <MinusIcon />}
  </NumberFieldPrimitiveDecrement>
);

export const NumberFieldIncrement = ({
  children,
  className,
  ...props
}: NumberFieldIncrementProps) => (
  <NumberFieldPrimitiveIncrement
    aria-label="Increment"
    className={cn(STEPPER_CLASS, "rounded-r-md border-l-0", className)}
    data-slot="number-field-increment"
    {...props}
  >
    {children ?? <PlusIcon />}
  </NumberFieldPrimitiveIncrement>
);

export const NumberFieldScrubArea = ({
  className,
  ...props
}: NumberFieldScrubAreaProps) => (
  <NumberFieldPrimitiveScrubArea
    className={cn("cursor-ew-resize select-none", className)}
    data-slot="number-field-scrub-area"
    {...props}
  />
);

/**
 * SmoothUI Number Field — UI SDK edition.
 * Convenience API with label + steppers; use compounds for custom layouts.
 */
export default function NumberField({
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  className,
  defaultValue,
  disabled,
  form,
  label,
  max,
  min,
  name,
  onValueChange,
  readOnly,
  required,
  step,
  value,
  ...inputProps
}: NumberFieldProps) {
  const id = useId();

  return (
    <NumberFieldRoot
      className={className}
      defaultValue={defaultValue}
      disabled={disabled}
      form={form}
      max={max}
      min={min}
      name={name}
      onValueChange={(next) => {
        onValueChange?.(next);
      }}
      readOnly={readOnly}
      required={required}
      step={step}
      value={value}
    >
      {label ? (
        <NumberFieldScrubArea>
          <span
            className="cursor-ew-resize font-medium text-sm leading-none"
            id={id}
          >
            {label}
          </span>
        </NumberFieldScrubArea>
      ) : null}
      <NumberFieldGroup>
        <NumberFieldDecrement
          aria-describedby={labelledBy ?? (label ? id : undefined)}
        />
        <NumberFieldInput
          {...inputProps}
          aria-label={label ? undefined : ariaLabel}
          aria-labelledby={labelledBy ?? (label ? id : undefined)}
        />
        <NumberFieldIncrement
          aria-describedby={labelledBy ?? (label ? id : undefined)}
        />
      </NumberFieldGroup>
    </NumberFieldRoot>
  );
}
