"use client";

import {
  Content as TabsContent,
  List as TabsList,
  Root as TabsRoot,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { cn } from "@repo/smoothui-utils";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { DURATION_INSTANT, spring } from "../../lib/animation";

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
  const layoutId = useId();
  const reduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState(() =>
    toTabValue(defaultTab || (tabs[0]?.name ?? "")),
  );

  return (
    <TabsRoot
      className={cn(
        "group/phototab relative aspect-square w-auto max-w-full overflow-hidden",
        className,
      )}
      onValueChange={(value) => {
        if (typeof value === "string") {
          setActiveTab(value);
        }
      }}
      orientation="horizontal"
      style={{ height: `${height}px` }}
      value={activeTab}
    >
      <LayoutGroup id={layoutId}>
        <TabsList
          aria-label="Phototab Tabs"
          className={cn(
            "overlay-surface absolute inset-x-0 bottom-3 z-10 mx-auto flex w-max max-w-[calc(100%-1rem)] items-center gap-0.5 overflow-x-auto rounded-(--sui-panel-radius) border border-border bg-popover p-1 text-popover-foreground transition-[translate] duration-300 ease-out group-hover/phototab:translate-y-0 group-has-[:focus-visible]/phototab:translate-y-0 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:translate-y-[calc(100%+1rem)]",
            tabListClassName,
          )}
        >
          {tabs.map((tab) => (
            <TabsTrigger
              aria-label={tab.name}
              className={cn(
                "focus-ring state-transition relative isolate grid size-10 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground outline-none hover:text-popover-foreground focus-visible:ring-inset aria-selected:text-popover-foreground motion-reduce:transition-none [&_svg]:size-[18px]",
                tabTriggerClassName,
              )}
              key={tab.name}
              value={toTabValue(tab.name)}
            >
              {activeTab === toTabValue(tab.name) ? (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-sm bg-background"
                  initial={false}
                  layoutId="active-tab"
                  transition={reduced ? DURATION_INSTANT : spring.moderate}
                />
              ) : null}
              <span aria-hidden="true" className="relative">
                {tab.icon}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </LayoutGroup>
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
              imageClassName,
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
