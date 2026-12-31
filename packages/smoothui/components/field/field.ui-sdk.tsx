"use client";

import { cn } from "@repo/smoothui-utils";
import {
  FieldControl as FieldPrimitiveControl,
  FieldDescription as FieldPrimitiveDescription,
  FieldError as FieldPrimitiveError,
  FieldLabel as FieldPrimitiveLabel,
  Field as FieldPrimitiveRoot,
} from "@ui-sdk/react/field";
import type { ComponentProps } from "react";

export type FieldProps = ComponentProps<typeof FieldPrimitiveRoot>;
export type FieldLabelProps = ComponentProps<typeof FieldPrimitiveLabel>;
export type FieldDescriptionProps = ComponentProps<
  typeof FieldPrimitiveDescription
>;
export type FieldErrorProps = ComponentProps<typeof FieldPrimitiveError>;
export type FieldControlProps = ComponentProps<typeof FieldPrimitiveControl>;

/**
 * SmoothUI Field — UI SDK edition.
 * Groups label, description, control, and error for accessible forms.
 */
const Field = ({ className, ...props }: FieldProps) => (
  <FieldPrimitiveRoot
    className={cn("flex w-full flex-col gap-1.5", className)}
    data-slot="field"
    {...props}
  />
);

const FieldLabel = ({ className, ...props }: FieldLabelProps) => (
  <FieldPrimitiveLabel
    className={cn(
      "font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:text-muted-foreground",
      className,
    )}
    data-slot="field-label"
    {...props}
  />
);

const FieldDescription = ({ className, ...props }: FieldDescriptionProps) => (
  <FieldPrimitiveDescription
    className={cn("text-muted-foreground text-sm", className)}
    data-slot="field-description"
    {...props}
  />
);

const FieldError = ({ className, ...props }: FieldErrorProps) => (
  <FieldPrimitiveError
    className={cn("text-destructive text-sm", className)}
    data-slot="field-error"
    {...props}
  />
);

const FieldControl = ({ className, ...props }: FieldControlProps) => (
  <FieldPrimitiveControl
    className={cn(
      "state-transition focus-ring flex h-(--sui-control) w-full rounded-md border border-input bg-card px-3 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-transparent disabled:cursor-not-allowed disabled:border-foreground/20 disabled:bg-muted disabled:text-muted-foreground disabled:placeholder:text-muted-foreground/70 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:pointer-fine:text-sm dark:aria-invalid:ring-destructive/40",
      className,
    )}
    data-slot="field-control"
    {...props}
  />
);

export { FieldControl, FieldDescription, FieldError, FieldLabel };

export default Field;
