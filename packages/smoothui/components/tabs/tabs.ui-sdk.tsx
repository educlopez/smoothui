"use client";

import { cn } from "@repo/smoothui-utils";
import {
  TabsIndicator as TabsPrimitiveIndicator,
  TabsList as TabsPrimitiveList,
  TabsPanel as TabsPrimitivePanel,
  Tabs as TabsPrimitiveRoot,
  TabsTab as TabsPrimitiveTab,
} from "@ui-sdk/react/tabs";
import {
  type ComponentProps,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
import {
  activeTabIndicatorStyle,
  composeIndicatorStyle,
  TabsMeasureValueContext,
  useActiveTabIndicatorBox,
} from "./use-active-tab-indicator";

export type TabsVariant = "underline" | "pill" | "segment";

export type TabsRootProps = ComponentProps<typeof TabsPrimitiveRoot> & {
  className?: string;
};

export type TabsListProps = ComponentProps<typeof TabsPrimitiveList> & {
  /** Select the tab on arrow-key focus instead of waiting for Enter or Space. */
  activateOnFocus?: boolean;
  /** Visual style for the list + indicator */
  variant?: TabsVariant;
  className?: string;
};

export type TabsTabProps = ComponentProps<typeof TabsPrimitiveTab> & {
  className?: string;
};

export type TabsPanelProps = ComponentProps<typeof TabsPrimitivePanel> & {
  /** Crossfade panels with opacity when true */
  animated?: boolean;
  className?: string;
};

export type TabsIndicatorProps = ComponentProps<
  typeof TabsPrimitiveIndicator
> & {
  className?: string;
};

/** Convenience alias for AutoTypeTable / default root */
export type TabsProps = TabsRootProps;

const TabsVariantContext = createContext<TabsVariant>("underline");
const TabsListActivationContext = createContext<
  ((activate: boolean | undefined) => void) | null
>(null);

const listStyles = (variant: TabsVariant) =>
  cn(
    "relative flex min-w-0",
    variant === "underline" && "w-full gap-1 border-border border-b",
    variant === "pill" && "w-fit gap-1 rounded-full bg-foreground/10 p-1",
    variant === "segment" && "w-full gap-0 rounded-lg bg-foreground/10 p-1",
  );

const tabStyles = (variant: TabsVariant) =>
  cn(
    "relative z-10 inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 px-4 font-medium text-sm outline-none",
    "text-muted-foreground transition-colors hover:text-foreground",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "aria-selected:text-foreground data-disabled:pointer-events-none data-disabled:text-muted-foreground",
    variant === "underline"
      ? "min-h-(--sui-control) rounded-t-md"
      : "min-h-[calc(var(--sui-control)-0.5rem)] pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-(--sui-control) pointer-coarse:after:-translate-y-1/2",
    variant === "pill" && "rounded-full",
    variant === "segment" && "min-w-0 flex-1 rounded-md",
  );

const indicatorStyles = (variant: TabsVariant, reduceMotion: boolean) =>
  cn(
    "pointer-events-none absolute top-0 left-0 z-0",
    reduceMotion
      ? "transition-none"
      : "transition-[transform,width,height] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
    variant === "underline" && "bg-brand",
    variant === "pill" &&
      "rounded-full border border-foreground/15 bg-background shadow-sm dark:bg-foreground/15",
    variant === "segment" &&
      "rounded-md border border-foreground/15 bg-background shadow-sm dark:bg-foreground/15",
  );

/**
 * SmoothUI Tabs — UI SDK edition.
 * Compound: TabsRoot, TabsList (variant), TabsTab, TabsPanel, TabsIndicator.
 */
const TabsRoot = ({
  activation,
  className,
  value,
  defaultValue,
  onValueChange,
  ...props
}: TabsRootProps) => {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const [listActivation, setListActivation] = useState<boolean>();
  const current = value === undefined ? uncontrolled : value;

  return (
    <TabsMeasureValueContext.Provider value={current}>
      <TabsListActivationContext.Provider value={setListActivation}>
        <TabsPrimitiveRoot
          activation={activation ?? (listActivation ? "automatic" : "manual")}
          className={cn("flex w-full min-w-0 flex-col", className)}
          data-slot="tabs"
          defaultValue={defaultValue}
          onValueChange={(next, eventDetails) => {
            if (value === undefined) {
              setUncontrolled(next);
            }
            onValueChange?.(next, eventDetails);
          }}
          value={value}
          {...props}
        />
      </TabsListActivationContext.Provider>
    </TabsMeasureValueContext.Provider>
  );
};

const TabsList = ({
  activateOnFocus,
  className,
  variant = "underline",
  children,
  ...props
}: TabsListProps) => {
  const setActivation = useContext(TabsListActivationContext);
  useEffect(() => {
    setActivation?.(activateOnFocus);
    return () => setActivation?.(undefined);
  }, [activateOnFocus, setActivation]);

  return (
    <TabsVariantContext.Provider value={variant}>
      <TabsPrimitiveList
        className={cn(listStyles(variant), className)}
        data-slot="tabs-list"
        {...props}
      >
        {children}
      </TabsPrimitiveList>
    </TabsVariantContext.Provider>
  );
};

const TabsTab = ({ className, ...props }: TabsTabProps) => {
  const variant = useContext(TabsVariantContext);
  return (
    <TabsPrimitiveTab
      className={cn(tabStyles(variant), className)}
      data-slot="tabs-tab"
      {...props}
    />
  );
};

const TabsPanel = ({
  className,
  animated = false,
  ...props
}: TabsPanelProps) => {
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  return (
    <TabsPrimitivePanel
      className={cn(
        "min-w-0 pt-4 text-muted-foreground text-sm leading-relaxed outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        // The outgoing panel leaves the layout the moment it starts to exit;
        // until then it sits in the flow next to the incoming one for a frame.
        "data-ending-style:hidden",
        // Fade in only. Fading the outgoing panel out keeps it in the flow next
        // to the incoming one for the whole transition, so the pair stacks and
        // the tab list and everything below it jump by a panel's height.
        animated &&
          (shouldReduceMotion
            ? "data-starting-style:opacity-0"
            : "transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-starting-style:opacity-0"),
        className,
      )}
      data-slot="tabs-panel"
      {...props}
    />
  );
};

const TabsIndicator = ({ className, style, ...props }: TabsIndicatorProps) => {
  const variant = useContext(TabsVariantContext);
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  const { box, ref } = useActiveTabIndicatorBox();
  const measured = activeTabIndicatorStyle(variant, box);

  return (
    <TabsPrimitiveIndicator
      className={cn(indicatorStyles(variant, !!shouldReduceMotion), className)}
      data-slot="tabs-indicator"
      ref={ref}
      style={composeIndicatorStyle(measured, style)}
      {...props}
    />
  );
};

export { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab };

export default TabsRoot;
