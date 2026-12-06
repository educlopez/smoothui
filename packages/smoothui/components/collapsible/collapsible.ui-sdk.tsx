"use client";

import { cn } from "@repo/smoothui-utils";
import {
  CollapsiblePanel as CollapsiblePrimitivePanel,
  Collapsible as CollapsiblePrimitiveRoot,
  CollapsibleTrigger as CollapsiblePrimitiveTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronDown } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";

export type CollapsibleRootProps = ComponentProps<
  typeof CollapsiblePrimitiveRoot
> & {
  className?: string;
};

export type CollapsibleTriggerProps = ComponentProps<
  typeof CollapsiblePrimitiveTrigger
> & {
  className?: string;
  children?: ReactNode;
  hideChevron?: boolean;
};

export type CollapsiblePanelProps = ComponentProps<
  typeof CollapsiblePrimitivePanel
> & {
  className?: string;
  children?: ReactNode;
};

/** Convenience alias for AutoTypeTable */
export type CollapsibleProps = CollapsibleRootProps;

const PANEL_EASE = "ease-[cubic-bezier(0.23,1,0.32,1)]";

/**
 * SmoothUI Collapsible — UI SDK edition.
 * Single bordered card: open/close never changes outer width.
 */
const CollapsibleRoot = ({ className, ...props }: CollapsibleRootProps) => (
  <CollapsiblePrimitiveRoot
    className={cn(
      "flex w-full min-w-0 flex-col overflow-hidden rounded-lg border border-foreground/20 bg-background",
      className
    )}
    data-slot="collapsible"
    {...props}
  />
);

const CollapsibleTrigger = ({
  className,
  children,
  hideChevron = false,
  ...props
}: CollapsibleTriggerProps) => {
  const shouldReduceMotion = useReducedMotion();
  return (
    <CollapsiblePrimitiveTrigger
      className={cn(
        "group flex w-full min-w-0 select-none items-center justify-between gap-3 border-border border-transparent border-b bg-transparent px-4 py-3 text-left font-medium text-sm outline-none",
        "hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        "data-disabled:pointer-events-none data-disabled:text-muted-foreground",
        "data-open:border-border",
        className
      )}
      data-slot="collapsible-trigger"
      {...props}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {hideChevron ? null : (
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted-foreground",
            shouldReduceMotion
              ? "transition-none"
              : `transition-transform duration-200 ${PANEL_EASE}`,
            "group-data-open:rotate-180"
          )}
        />
      )}
    </CollapsiblePrimitiveTrigger>
  );
};

const CollapsiblePanel = ({
  className,
  children,
  ...props
}: CollapsiblePanelProps) => {
  const shouldReduceMotion = useReducedMotion();
  return (
    <CollapsiblePrimitivePanel
      className={cn(
        "h-[var(--collapsible-panel-height)] overflow-hidden text-muted-foreground text-sm",
        shouldReduceMotion
          ? "data-ending-style:h-0 data-starting-style:h-0 [&[hidden]:not([hidden='until-found'])]:hidden"
          : `transition-opacity duration-200 ${PANEL_EASE} data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0 [&[hidden]:not([hidden='until-found'])]:hidden`,
        className
      )}
      data-slot="collapsible-panel"
      {...props}
    >
      <div className="space-y-1 px-4 pt-1 pb-4 leading-relaxed">{children}</div>
    </CollapsiblePrimitivePanel>
  );
};

export { CollapsiblePanel, CollapsibleRoot, CollapsibleTrigger };

export default CollapsibleRoot;
