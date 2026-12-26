"use client";

import { cn } from "@repo/smoothui-utils";
import {
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuContent as MenuPopup,
  Menu as MenuRoot,
  MenuSeparator,
  MenuSubContent,
  MenuSub as MenuSubmenuRoot,
  MenuSubTrigger as MenuSubmenuTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { motion, useReducedMotion } from "motion/react";
import type React from "react";
import { isValidElement, useState } from "react";
import { SPRING_DEFAULT } from "../../lib/animation";

const ChevronRightIcon = () => (
  <svg
    aria-hidden="true"
    className="ml-auto size-4"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export interface DropdownMenuProps {
  /** Alignment of the dropdown relative to the trigger */
  align?: "start" | "center" | "end";
  /** The trigger element that opens the menu */
  children: React.ReactNode;
  /** Optional CSS class for the content container */
  className?: string;
  /** Menu items to render */
  items: DropdownMenuItemConfig[];
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Controlled open state */
  open?: boolean;
  /** Side offset for the dropdown content */
  sideOffset?: number;
}

export interface DropdownMenuItemConfig {
  /** Nested submenu items */
  children?: DropdownMenuItemConfig[];
  /** Whether the item is disabled */
  disabled?: boolean;
  /** Renders a group label instead of an item */
  groupLabel?: string;
  /** Optional icon to display before the label */
  icon?: React.ReactNode;
  /** Unique key for the item */
  key: string;
  /** Display label */
  label: string;
  /** Callback when item is selected */
  onSelect?: () => void;
  /** Renders a separator instead of an item */
  separator?: boolean;
  /** Optional keyboard shortcut text to display */
  shortcut?: string;
  /** Destructive variant styling */
  variant?: "default" | "destructive";
}

const POPUP_CLASS =
  "max-h-[var(--available-height)] min-w-[8rem] origin-[var(--transform-origin)] overflow-x-hidden overflow-y-auto rounded-(--sui-panel-radius) border overlay-surface bg-popover p-1 text-popover-foreground";

const ITEM_CLASS =
  "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 pointer-coarse:min-h-(--sui-control-lg) text-sm outline-hidden data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0";

const DESTRUCTIVE_ITEM_CLASS =
  "data-highlighted:bg-destructive/10 data-highlighted:text-destructive dark:data-highlighted:bg-destructive/20 [&_svg]:!text-destructive text-destructive";

const SUBTRIGGER_CLASS =
  "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 pointer-coarse:min-h-(--sui-control-lg) text-sm outline-hidden data-highlighted:bg-accent data-highlighted:text-accent-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0";

const Shortcut = ({ children }: { children: React.ReactNode }) => (
  <span
    className="ml-auto text-muted-foreground text-xs tracking-widest"
    data-slot="dropdown-menu-shortcut"
  >
    {children}
  </span>
);

/**
 * SmoothUI DropdownMenu — UI SDK edition.
 * Same public props as the Radix twin; headless via `@ui-sdk/react/menu`.
 */
export default function DropdownMenu({
  children,
  items,
  className,
  open,
  onOpenChange,
  sideOffset = 4,
  align = "start",
}: DropdownMenuProps) {
  const shouldReduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);

  const controlledOpen = open ?? isOpen;
  const handleOpenChange = (value: boolean) => {
    setIsOpen(value);
    onOpenChange?.(value);
  };

  const renderItem = (item: DropdownMenuItemConfig, index: number) => {
    if (item.separator) {
      return (
        <MenuSeparator className="-mx-1 my-1 h-px bg-border" key={item.key} />
      );
    }

    if (item.groupLabel) {
      return (
        <MenuGroup key={item.key}>
          <MenuGroupLabel className="px-2 py-1.5 font-medium text-sm">
            {item.groupLabel}
          </MenuGroupLabel>
        </MenuGroup>
      );
    }

    if (item.children && item.children.length > 0) {
      return (
        <MenuSubmenuRoot key={item.key}>
          <MenuSubmenuTrigger
            className={SUBTRIGGER_CLASS}
            disabled={item.disabled}
          >
            {item.icon ? <span className="mr-2">{item.icon}</span> : null}
            {item.label}
            <ChevronRightIcon />
          </MenuSubmenuTrigger>
          <MenuSubContent className={POPUP_CLASS} sideOffset={2}>
            {item.children.map((child, childIndex) =>
              renderItem(child, childIndex),
            )}
          </MenuSubContent>
        </MenuSubmenuRoot>
      );
    }

    return (
      <motion.div
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
        key={item.key}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { ...SPRING_DEFAULT, delay: index * 0.02 }
        }
      >
        <MenuItem
          className={cn(
            ITEM_CLASS,
            item.variant === "destructive" && DESTRUCTIVE_ITEM_CLASS,
          )}
          data-variant={item.variant ?? "default"}
          disabled={item.disabled}
          onSelect={item.onSelect}
        >
          {item.icon ? <span className="mr-2">{item.icon}</span> : null}
          {item.label}
          {item.shortcut ? <Shortcut>{item.shortcut}</Shortcut> : null}
        </MenuItem>
      </motion.div>
    );
  };

  const trigger = isValidElement(children) ? (
    <MenuTrigger render={children} />
  ) : (
    <MenuTrigger>{children}</MenuTrigger>
  );

  return (
    <MenuRoot onOpenChange={handleOpenChange} open={controlledOpen}>
      {trigger}
      <MenuPopup
        align={align}
        sideOffset={sideOffset}
        className={cn("origin-top", POPUP_CLASS, className)}
        render={
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.95, y: -4 }
            }
            transition={shouldReduceMotion ? { duration: 0 } : SPRING_DEFAULT}
          />
        }
      >
        <MenuGroup>
          {items.map((item, index) => renderItem(item, index))}
        </MenuGroup>
      </MenuPopup>
    </MenuRoot>
  );
}
