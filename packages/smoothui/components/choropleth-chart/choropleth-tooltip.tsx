"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  type ChoroplethActive,
  useChoropleth,
  withChoroplethLayer,
} from "./choropleth-context";
import type { ChoroplethFeatureData } from "./choropleth-geometry";
import { useChoroplethMessages } from "./choropleth-messages";

/** What a custom `content` receives: the region (or null for a marker) and the marker label. */
export interface ChoroplethTooltipContentProps {
  feature: ChoroplethFeatureData | null;
  index: number;
  /** The label of the marker under the pointer, when it is a marker. */
  markerLabel?: string;
  name: string;
  value: number | null;
}

export interface ChoroplethTooltipProps {
  className?: string;
  /** Replaces the panel content. */
  content?: (props: ChoroplethTooltipContentProps) => React.ReactNode;
  /** Fade the panel out when hover ends; false hides it at once. Defaults to true. */
  exit?: boolean;
  /** Formats the value; wins over the root's `valueFormat` and `formatValue`. */
  formatValue?: (value: number) => string;
  /** Name of a region; defaults to the root's `getFeatureName`. */
  getFeatureName?: (feature: ChoroplethFeatureData, index: number) => string;
  /** Value of a region; defaults to the root's `getFeatureValue`. */
  getFeatureValue?: (
    feature: ChoroplethFeatureData,
    index: number,
  ) => number | null | undefined;
  /** Grace period in milliseconds before hiding, so the panel moves to the next region across a border. Defaults to 120. */
  hideDelay?: number;
  /** Label of the value row. Defaults to the default "Value". */
  valueLabel?: string;
}

const PANEL_GAP = 12;
const PANEL_WIDTH_ESTIMATE = 176;
const PANEL_HEIGHT_ESTIMATE = 64;

function sameActive(a: ChoroplethActive | null, b: ChoroplethActive | null) {
  if (a === b) {
    return true;
  }
  if (!(a && b) || a.kind !== b.kind) {
    return false;
  }
  return a.kind === "feature"
    ? a.index === (b as typeof a).index
    : a.key === (b as typeof a).key;
}

function ChoroplethTooltipImpl({
  content,
  formatValue,
  getFeatureName,
  getFeatureValue,
  valueLabel,
  hideDelay = 120,
  exit = true,
  className,
}: ChoroplethTooltipProps) {
  const chart = useChoropleth();
  const messages = useChoroplethMessages();
  const reducedMotion = useReducedMotion() === true;
  const {
    active,
    pointer,
    features,
    toScreen,
    margin,
    width,
    height,
    format,
    motion: m,
  } = chart;

  // Keep the last target for `hideDelay`, so crossing a border does not flash the panel.
  const [held, setHeld] = React.useState<ChoroplethActive | null>(active);
  if (active ? !sameActive(held, active) : hideDelay <= 0 && held !== null) {
    setHeld(active);
  }
  React.useEffect(() => {
    if (active || hideDelay <= 0) {
      return;
    }
    const id = window.setTimeout(() => setHeld(null), hideDelay);
    return () => window.clearTimeout(id);
  }, [active, hideDelay]);
  let shown: ChoroplethActive | null = hideDelay <= 0 ? null : held;
  if (active) {
    shown = sameActive(held, active) ? held : active;
  }
  // The last pointer position, so a panel held through `hideDelay` stays where it was.
  const [lastPointer, setLastPointer] = React.useState<[number, number] | null>(
    pointer,
  );
  if (pointer && pointer !== lastPointer) {
    setLastPointer(pointer);
  }
  const anchorPointer = pointer ?? lastPointer;

  let body: React.ReactNode = null;
  let anchor: [number, number] | null = null;
  if (shown?.kind === "feature") {
    const entry = features[shown.index];
    if (entry) {
      const name = getFeatureName
        ? getFeatureName(entry.feature, entry.index)
        : entry.name;
      const raw = getFeatureValue
        ? getFeatureValue(entry.feature, entry.index)
        : entry.value;
      const value =
        typeof raw === "number" && Number.isFinite(raw) ? raw : null;
      const write = formatValue ?? format.value;
      anchor =
        shown.source === "pointer" && anchorPointer
          ? anchorPointer
          : (() => {
              const [x, y] = toScreen(entry.centroid);
              return [x + margin.left, y + margin.top] as [number, number];
            })();
      body = content ? (
        content({ feature: entry.feature, index: entry.index, name, value })
      ) : (
        <>
          <p className="mb-1 font-medium text-xs">{name}</p>
          <p className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">
              {valueLabel ?? messages.value}
            </span>
            <span className="ms-auto ps-3 font-medium tabular-nums">
              {value === null ? messages.noData : write(value)}
            </span>
          </p>
        </>
      );
    }
  } else if (shown?.kind === "marker") {
    anchor = [shown.point[0] + margin.left, shown.point[1] + margin.top];
    body = content ? (
      content({
        feature: null,
        index: -1,
        markerLabel: shown.label,
        name: shown.label,
        value: null,
      })
    ) : (
      <p className="font-medium text-xs">{shown.label}</p>
    );
  }

  const fullWidth = width + margin.left + margin.right;
  const fullHeight = height + margin.top + margin.bottom;
  let left = 0;
  if (anchor) {
    left =
      anchor[0] + PANEL_GAP + PANEL_WIDTH_ESTIMATE > fullWidth
        ? anchor[0] - PANEL_GAP - PANEL_WIDTH_ESTIMATE
        : anchor[0] + PANEL_GAP;
  }
  const top = anchor
    ? Math.max(
        0,
        Math.min(
          fullHeight - PANEL_HEIGHT_ESTIMATE,
          anchor[1] - PANEL_HEIGHT_ESTIMATE / 2,
        ),
      )
    : 0;
  const transition = reducedMotion
    ? { duration: 0 }
    : { duration: m.tooltip.duration, ease: m.tooltip.ease };

  return (
    <AnimatePresence>
      {anchor && body ? (
        <motion.div
          key="panel"
          data-slot="choropleth-tooltip"
          aria-hidden="true"
          initial={{ opacity: 0, x: left, y: top }}
          animate={{ opacity: 1, x: left, y: top }}
          exit={
            exit ? { opacity: 0 } : { opacity: 0, transition: { duration: 0 } }
          }
          transition={transition}
          className={cn(
            "overlay-surface absolute top-0 left-0 z-20 min-w-36 max-w-64 rounded-lg bg-popover px-3 py-2 text-popover-foreground",
            className,
          )}
        >
          {body}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** The panel for the region or marker under the pointer, or the region the keyboard is on. */
export const ChoroplethTooltip = withChoroplethLayer(
  ChoroplethTooltipImpl,
  "html",
);
