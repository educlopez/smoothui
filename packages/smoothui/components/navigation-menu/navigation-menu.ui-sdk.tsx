"use client";

import { cn } from "@repo/smoothui-utils";
import {
  NavigationMenuContent as NavPrimitiveContent,
  NavigationMenuLinkIcon as NavPrimitiveIcon,
  NavigationMenuItem as NavPrimitiveItem,
  NavigationMenuLink as NavPrimitiveLink,
  NavigationMenuList as NavPrimitiveList,
  NavigationMenu as NavPrimitiveRoot,
  NavigationMenuTrigger as NavPrimitiveTrigger,
  NavigationMenuViewport as NavPrimitiveViewport,
} from "@ui-sdk/react/navigation-menu";
import type { ComponentProps, ReactNode, SVGProps } from "react";

export interface NavigationMenuProps {
  children?: ReactNode;
  className?: string;
}

export type NavigationMenuRootProps = Omit<
  ComponentProps<typeof NavPrimitiveRoot>,
  "className"
> & { className?: string };
export type NavigationMenuListProps = Omit<
  ComponentProps<typeof NavPrimitiveList>,
  "className"
> & { className?: string };
export type NavigationMenuItemProps = Omit<
  ComponentProps<typeof NavPrimitiveItem>,
  "className"
> & { className?: string };
export type NavigationMenuTriggerProps = Omit<
  ComponentProps<typeof NavPrimitiveTrigger>,
  "className"
> & { className?: string };
export type NavigationMenuContentProps = Omit<
  ComponentProps<typeof NavPrimitiveContent>,
  "className"
> & { className?: string };
export type NavigationMenuLinkProps = Omit<
  ComponentProps<typeof NavPrimitiveLink>,
  "className"
> & { className?: string };
export type NavigationMenuViewportProps = Omit<
  ComponentProps<typeof NavPrimitiveViewport>,
  "className"
> & { className?: string };

const TRIGGER_CLASS =
  "inline-flex h-9 select-none items-center gap-1 rounded-md px-3 font-medium text-sm focus-ring state-transition outline-none hover:bg-muted focus-visible:bg-muted data-popup-open:bg-muted";

const LINK_CLASS =
  "block select-none rounded-md p-3 text-sm focus-ring state-transition outline-none hover:bg-muted focus-visible:bg-muted";

const CaretDownIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    fill="currentColor"
    height="12"
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="12"
    {...props}
  >
    <path d="M12 6H4l4 4.5z" />
  </svg>
);

export const NavigationMenuRoot = ({
  className,
  ...props
}: NavigationMenuRootProps) => (
  <NavPrimitiveRoot
    className={cn("relative flex max-w-max flex-1 items-center", className)}
    data-slot="navigation-menu"
    {...props}
  />
);

export const NavigationMenuList = ({
  className,
  ...props
}: NavigationMenuListProps) => (
  <NavPrimitiveList
    className={cn(
      "group flex flex-1 list-none items-center justify-center gap-1",
      className,
    )}
    data-slot="navigation-menu-list"
    {...props}
  />
);

export const NavigationMenuItem = ({
  className,
  ...props
}: NavigationMenuItemProps) => (
  <NavPrimitiveItem
    className={cn(className)}
    data-slot="navigation-menu-item"
    {...props}
  />
);

export const NavigationMenuTrigger = ({
  children,
  className,
  ...props
}: NavigationMenuTriggerProps) => (
  <NavPrimitiveTrigger
    className={cn(TRIGGER_CLASS, className)}
    data-slot="navigation-menu-trigger"
    {...props}
  >
    {(state) => (
      <>
        {typeof children === "function" ? children(state) : (children ?? null)}
        <NavPrimitiveIcon className="relative top-px transition-transform duration-200 ease-out data-popup-open:rotate-180 motion-reduce:transition-none">
          <CaretDownIcon />
        </NavPrimitiveIcon>
      </>
    )}
  </NavPrimitiveTrigger>
);

export const NavigationMenuContent = ({
  className,
  ...props
}: NavigationMenuContentProps) => (
  <NavPrimitiveContent
    className={cn(
      "w-auto p-2 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
      className,
    )}
    data-slot="navigation-menu-content"
    {...props}
  />
);

export const NavigationMenuLink = ({
  className,
  ...props
}: NavigationMenuLinkProps) => (
  <NavPrimitiveLink
    className={cn(LINK_CLASS, className)}
    data-slot="navigation-menu-link"
    {...props}
  />
);

export const NavigationMenuViewport = ({
  className,
  collisionPadding = 16,
  sideOffset = 8,
  ...props
}: NavigationMenuViewportProps) => (
  <NavPrimitiveViewport
    className={cn(
      "overlay-surface relative h-[var(--popup-height)] w-[var(--popup-width)] origin-[var(--transform-origin)] overflow-hidden rounded-(--sui-panel-radius) border bg-popover text-popover-foreground transition-[width,height,scale,opacity] duration-200 ease-out data-ending-style:scale-[0.98] data-starting-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
      className,
    )}
    collisionPadding={collisionPadding}
    data-slot="navigation-menu-viewport"
    sideOffset={sideOffset}
    {...props}
  />
);

/**
 * SmoothUI Navigation Menu — UI SDK edition.
 * Convenience root; nest List / Item / Trigger / Content / Viewport.
 */
export default function NavigationMenu({
  children,
  className,
}: NavigationMenuProps) {
  return (
    <NavigationMenuRoot className={className}>{children}</NavigationMenuRoot>
  );
}
