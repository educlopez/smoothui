"use client";

import { cn } from "@repo/smoothui-utils";
import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@ui-sdk/react/menu";
import { ChevronRightIcon } from "lucide-react";
import { isValidElement, type ReactNode } from "react";

export interface ContextMenuProps {
  /** The trigger element that opens the context menu on right-click */
  children: ReactNode;
  /** Optional CSS class for the content container */
  className?: string;
  /** Menu items to render */
  items: ContextMenuItemConfig[];
}

export interface ContextMenuItemConfig {
  /** Nested submenu items */
  children?: ContextMenuItemConfig[];
  /** Whether the item is disabled */
  disabled?: boolean;
  /** Renders a group label instead of an item */
  groupLabel?: string;
  /** Optional icon to display before the label */
  icon?: ReactNode;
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

const SURFACE_CLASS =
  "overlay-surface z-50 min-w-32 rounded-(--sui-panel-radius) border border-border bg-popover p-1 text-popover-foreground outline-none data-starting-style:opacity-0 data-ending-style:opacity-0 motion-safe:transition-opacity";
const ITEM_CLASS =
  "flex min-h-(--sui-control-sm) pointer-coarse:min-h-(--sui-control-lg) select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-muted data-highlighted:text-foreground data-disabled:opacity-50";

function MenuEntries({ items }: { items: ContextMenuItemConfig[] }) {
  return items.map(
    ({
      children,
      disabled,
      groupLabel,
      icon,
      key,
      label,
      onSelect,
      separator,
      shortcut,
      variant,
    }) => {
      if (separator) {
        return <MenuSeparator className="my-1 border-border" key={key} />;
      }
      if (groupLabel) {
        return (
          <MenuGroup key={key}>
            <MenuGroupLabel className="px-2 py-1 font-medium text-sm">
              {groupLabel}
            </MenuGroupLabel>
          </MenuGroup>
        );
      }
      if (children?.length) {
        return (
          <MenuSub key={key}>
            <MenuSubTrigger className={ITEM_CLASS} disabled={disabled}>
              {icon}
              {label}
              <ChevronRightIcon aria-hidden="true" className="ms-auto size-4" />
            </MenuSubTrigger>
            <MenuSubContent className={SURFACE_CLASS}>
              <MenuEntries items={children} />
            </MenuSubContent>
          </MenuSub>
        );
      }
      return (
        <MenuItem
          className={cn(
            ITEM_CLASS,
            variant === "destructive" && "text-destructive-ink",
          )}
          disabled={disabled}
          key={key}
          onSelect={onSelect}
        >
          {icon}
          {label}
          {shortcut ? (
            <span className="ms-auto text-muted-foreground text-xs">
              {shortcut}
            </span>
          ) : null}
        </MenuItem>
      );
    },
  );
}

export default function ContextMenu({
  children,
  className,
  items,
}: ContextMenuProps) {
  return (
    <Menu>
      {isValidElement(children) ? (
        <MenuContextTrigger render={children} />
      ) : (
        <MenuContextTrigger>{children}</MenuContextTrigger>
      )}
      <MenuContent className={cn(SURFACE_CLASS, className)}>
        <MenuEntries items={items} />
      </MenuContent>
    </Menu>
  );
}
