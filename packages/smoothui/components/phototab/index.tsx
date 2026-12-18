"use client";

import {
  Content as TabsContent,
  List as TabsList,
  Root as TabsRoot,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { cn } from "@repo/smoothui-utils";

/**
 * Tab definition for Phototab
 */
export interface PhototabTab {
  /** Tab icon (ReactNode) */
  icon: React.ReactNode;
  /** Tab image (string: URL or import) */
  image: string;
  /** Tab label */
  name: string;
}

export interface PhototabProps {
  /** Class name for root */
  className?: string;
  /** Default selected tab name */
  defaultTab?: string;
  /** Height of the component in pixels */
  height?: number;
  /** Class name for image */
  imageClassName?: string;
  /** Class name for tab list */
  tabListClassName?: string;
  /** Array of tabs to display */
  tabs: PhototabTab[];
  /** Class name for tab trigger */
  tabTriggerClassName?: string;
}

const WHITESPACE = /\s+/g;

/**
 * Radix derives the trigger/panel element ids from the tab value, and an id may
 * not contain whitespace — a multi-word tab name such as "Tab 1" produced an
 * `aria-controls` that resolved to nothing, breaking the tab/panel pairing for
 * assistive tech. Values are slugged so the generated ids stay valid.
 */
const toTabValue = (name: string) => name.replace(WHITESPACE, "-");

export default function Phototab({
  tabs,
  defaultTab,
  height = 400,
  className = "",
  tabListClassName = "",
  tabTriggerClassName = "",
  imageClassName = "",
}: PhototabProps) {
  return (
    <TabsRoot
      className={cn(
        "relative aspect-square w-auto max-w-full overflow-hidden",
        className
      )}
      defaultValue={toTabValue(defaultTab || (tabs[0]?.name ?? ""))}
      orientation="horizontal"
      style={{ height: `${height}px` }}
    >
      <TabsList
        aria-label="Phototab Tabs"
        className={cn(
          "overlay-surface absolute inset-x-0 bottom-3 z-10 mx-auto flex w-max max-w-[calc(100%-1rem)] items-center gap-0.5 overflow-x-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground",
          tabListClassName
        )}
      >
        {tabs.map((tab) => (
          <TabsTrigger
            aria-label={tab.name}
            className={cn(
              "focus-ring state-transition grid size-10 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-popover-foreground focus-visible:ring-inset aria-selected:bg-background aria-selected:text-popover-foreground motion-reduce:transition-none [&_svg]:size-[18px]",
              tabTriggerClassName
            )}
            key={tab.name}
            value={toTabValue(tab.name)}
          >
            <span aria-hidden="true">{tab.icon}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent
          className="h-full w-full"
          key={tab.name}
          value={toTabValue(tab.name)}
        >
          <img
            alt={tab.name}
            className={cn(
              "h-full w-full rounded-2xl bg-primary object-cover",
              imageClassName
            )}
            draggable={false}
            height={height}
            loading="lazy"
            src={tab.image}
            width={400}
          />
        </TabsContent>
      ))}
    </TabsRoot>
  );
}
