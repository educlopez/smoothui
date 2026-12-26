"use client";

import { cn } from "@repo/smoothui-utils";
import {
  MenuItem,
  MenuContent as MenuPopup,
  Menu as MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Menubar as MenubarPrimitiveRoot } from "@ui-sdk/react/menubar";
import type { ComponentProps, ReactNode } from "react";

export interface MenubarProps {
  children?: ReactNode;
  className?: string;
}

export type MenubarRootProps = Omit<
  ComponentProps<typeof MenubarPrimitiveRoot>,
  "className"
> & { className?: string };
export type MenubarMenuProps = Omit<
  ComponentProps<typeof MenuRoot>,
  "className"
> & { className?: string };
export type MenubarTriggerProps = Omit<
  ComponentProps<typeof MenuTrigger>,
  "className"
> & { className?: string };
export type MenubarContentProps = Omit<
  ComponentProps<typeof MenuPopup>,
  "className"
> & {
  align?: "start" | "center" | "end";
  className?: string;
  sideOffset?: number;
};
export type MenubarItemProps = Omit<
  ComponentProps<typeof MenuItem>,
  "className"
> & { className?: string };
export type MenubarSeparatorProps = Omit<
  ComponentProps<typeof MenuSeparator>,
  "className"
> & { className?: string };

const TRIGGER_CLASS =
  "inline-flex h-full select-none items-center rounded-md px-2.5 font-medium text-sm focus-ring state-transition outline-none hover:bg-muted focus-visible:bg-muted data-popup-open:bg-muted";

const POPUP_CLASS =
  "z-50 min-w-40 origin-[var(--transform-origin)] rounded-(--sui-panel-radius) border overlay-surface bg-popover p-1 text-popover-foreground outline-none transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none";

const ITEM_CLASS =
  "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 pointer-coarse:min-h-(--sui-control-lg) text-sm outline-hidden data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export const MenubarRoot = ({ className, ...props }: MenubarRootProps) => (
  <MenubarPrimitiveRoot
    className={cn(
      "inline-flex h-(--sui-control) items-center gap-0.5 rounded-(--sui-panel-radius) border border-border bg-card p-1 shadow-xs",
      className,
    )}
    data-slot="menubar"
    {...props}
  />
);

export const MenubarMenu = ({ className, ...props }: MenubarMenuProps) => (
  <MenuRoot data-slot="menubar-menu" {...props} />
);

export const MenubarTrigger = ({
  className,
  ...props
}: MenubarTriggerProps) => (
  <MenuTrigger
    className={cn(TRIGGER_CLASS, className)}
    data-slot="menubar-trigger"
    {...props}
  />
);

export const MenubarContent = ({
  align = "start",
  className,
  sideOffset = 4,
  ...props
}: MenubarContentProps) => (
  <MenuPopup
    align={align}
    sideOffset={sideOffset}
    className={cn(POPUP_CLASS, className)}
    data-slot="menubar-content"
    {...props}
  />
);

export const MenubarItem = ({ className, ...props }: MenubarItemProps) => (
  <MenuItem
    className={cn(ITEM_CLASS, className)}
    data-slot="menubar-item"
    {...props}
  />
);

export const MenubarSeparator = ({
  className,
  ...props
}: MenubarSeparatorProps) => (
  <MenuSeparator
    className={cn("-mx-1 my-1 h-px bg-border", className)}
    data-slot="menubar-separator"
    {...props}
  />
);

/**
 * SmoothUI Menubar — UI SDK edition.
 * Convenience root; nest MenubarMenu / Trigger / Content / Item.
 */
export default function Menubar({ children, className }: MenubarProps) {
  return <MenubarRoot className={className}>{children}</MenubarRoot>;
}
