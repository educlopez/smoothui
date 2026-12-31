"use client";

import { cn } from "@repo/smoothui-utils";
import {
  ToolbarButton as ToolbarPrimitiveButton,
  ToolbarGroup as ToolbarPrimitiveGroup,
  ToolbarInput as ToolbarPrimitiveInput,
  ToolbarLink as ToolbarPrimitiveLink,
  Toolbar as ToolbarPrimitiveRoot,
  ToolbarSeparator as ToolbarPrimitiveSeparator,
} from "@ui-sdk/react/toolbar";
import type { ComponentProps, ReactNode } from "react";

export type ToolbarOrientation = "horizontal" | "vertical";

export interface ToolbarProps {
  /** Toolbar content */
  children?: ReactNode;
  /** Optional CSS class names */
  className?: string;
  /** Disable all items */
  disabled?: boolean;
  /** Layout direction */
  orientation?: ToolbarOrientation;
}

export type ToolbarRootProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveRoot>,
  "className"
> & { className?: string };
export type ToolbarGroupProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveGroup>,
  "className"
> & { className?: string };
export type ToolbarButtonProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveButton>,
  "className"
> & { className?: string };
export type ToolbarLinkProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveLink>,
  "className"
> & { className?: string };
export type ToolbarSeparatorProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveSeparator>,
  "className"
> & { className?: string };
export type ToolbarInputProps = Omit<
  ComponentProps<typeof ToolbarPrimitiveInput>,
  "className"
> & { className?: string };

const BUTTON_CLASS =
  "inline-flex h-[calc(var(--sui-control)-0.5rem-2px)] shrink-0 select-none items-center justify-center gap-1.5 rounded-md px-2.5 font-medium text-sm outline-none transition-colors hover:bg-muted focus-ring data-disabled:pointer-events-none data-disabled:opacity-50 data-pressed:bg-background data-pressed:shadow-sm dark:data-pressed:bg-foreground/15";

export const ToolbarRoot = ({ className, ...props }: ToolbarRootProps) => (
  <ToolbarPrimitiveRoot
    className={cn(
      "inline-flex items-center gap-1 rounded-(--sui-panel-radius) border border-border bg-card p-1 shadow-xs",
      "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
      className,
    )}
    data-slot="toolbar"
    {...props}
  />
);

export const ToolbarGroup = ({ className, ...props }: ToolbarGroupProps) => (
  <ToolbarPrimitiveGroup
    className={cn("flex items-center gap-0.5", className)}
    data-slot="toolbar-group"
    {...props}
  />
);

export const ToolbarButton = ({ className, ...props }: ToolbarButtonProps) => (
  <ToolbarPrimitiveButton
    className={cn(BUTTON_CLASS, className)}
    data-slot="toolbar-button"
    {...props}
  />
);

export const ToolbarLink = ({ className, ...props }: ToolbarLinkProps) => (
  <ToolbarPrimitiveLink
    className={cn(
      "focus-ring px-2.5 font-medium text-muted-foreground text-xs outline-none transition-colors hover:text-foreground",
      className,
    )}
    data-slot="toolbar-link"
    {...props}
  />
);

export const ToolbarSeparator = ({
  className,
  ...props
}: ToolbarSeparatorProps) => (
  <ToolbarPrimitiveSeparator
    className={cn(
      "mx-0.5 w-px self-stretch bg-foreground/25 data-[orientation=horizontal]:my-0.5 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
      className,
    )}
    data-slot="toolbar-separator"
    {...props}
  />
);

export const ToolbarInput = ({ className, ...props }: ToolbarInputProps) => (
  <ToolbarPrimitiveInput
    className={cn(
      "focus-ring h-[calc(var(--sui-control)-0.5rem-2px)] min-w-24 rounded-md border border-input bg-card px-2 text-sm outline-none focus-visible:border-transparent disabled:opacity-50",
      className,
    )}
    data-slot="toolbar-input"
    {...props}
  />
);

/**
 * SmoothUI Toolbar — UI SDK edition.
 * Convenience root; use compounds for groups, buttons, links, separators.
 */
export default function Toolbar({
  children,
  className,
  disabled,
  orientation = "horizontal",
}: ToolbarProps) {
  return (
    <ToolbarRoot
      className={className}
      disabled={disabled}
      orientation={orientation}
    >
      {children}
    </ToolbarRoot>
  );
}
