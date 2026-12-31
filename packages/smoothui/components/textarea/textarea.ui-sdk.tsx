"use client";

import { cn } from "@repo/smoothui-utils";
import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea";
import type { ComponentProps } from "react";

export type TextareaProps = Omit<
  ComponentProps<typeof TextareaPrimitive>,
  "className" | "type" | "size"
> & {
  /** Optional CSS class names */
  className?: string;
  /** Visible rows hint (maps to rows attribute) */
  rows?: number;
};

/** Same surface language as Input / FieldControl. */
const TEXTAREA_CLASS =
  "flex min-h-20 w-full min-w-0 resize-y rounded-md border border-input bg-card px-3 py-2 text-base md:pointer-fine:text-sm shadow-xs outline-none state-transition placeholder:text-muted-foreground focus-visible:border-transparent focus-ring disabled:cursor-not-allowed disabled:border-foreground/20 disabled:bg-muted disabled:text-muted-foreground disabled:placeholder:text-muted-foreground/70 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40";

/**
 * SmoothUI Textarea — UI SDK edition.
 */
const Textarea = ({ className, rows = 4, ...props }: TextareaProps) => (
  <TextareaPrimitive
    className={cn(TEXTAREA_CLASS, className)}
    data-slot="textarea"
    rows={rows}
    {...props}
  />
);

export default Textarea;
