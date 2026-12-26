"use client";

import { cn } from "@repo/smoothui-utils";
import { motion } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { CHART_FOCUS_RING } from "./chart-a11y";
import {
  categoryPixelOf,
  useAnnotationMessages,
  useRevealed,
} from "./chart-annotation-shared";
import {
  CHART_CHROME,
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";
import {
  type CartesianChartContextValue,
  useChart,
  withChartRole,
} from "./chart-context";
import { staggerDelay, useChartReducedMotion } from "./chart-motion";

const MARKER_STAGGER = 0.03;

/** An event pinned to a date. */
export interface ChartMarker {
  /** Role of the badge. Defaults to the card surface. */
  color?: ChartColor;
  /** Replaces the title and description in the tooltip. */
  content?: React.ReactNode;
  /** Matched to the rows by calendar day. */
  date: Date;
  /** Second tooltip line. */
  description?: string;
  /** Navigate on click. */
  href?: string;
  /** Lucide icon (or any small node) inside the badge. */
  icon: React.ReactNode;
  onClick?: () => void;
  /** Link target. Defaults to `_self`. */
  target?: "_blank" | "_self";
  /** Tooltip title and accessible name; unique per day. */
  title: string;
}

/**
 * @description Event badges along the category axis with a tooltip each, grouped when several fall on the same day.
 * @whenToUse Releases, incidents or campaigns shown in context with the metric they affected.
 */
export interface ChartMarkersProps {
  /** Staggered entrance after the reveal. Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** Markers to show; markers on the same day share one badge. */
  items: ChartMarker[];
  /** Dashed guide from the badge down through the plot. Defaults to true. */
  showLines?: boolean;
  /** Badge diameter in pixels. Defaults to 28. */
  size?: number;
}

const BADGE_GAP = 8;
const FAN_RADIUS = 1.6;
const MAX_TOOLTIP_ITEMS = 2;

function dayKey(date: Date): string {
  return date.toDateString();
}

/**
 * The markers on the day of the active point (pointer or keyboard), or an empty list. Call it from a component
 * rendered inside the chart, such as `ChartTooltip` children.
 */
export function useActiveMarkers(items: ChartMarker[]): ChartMarker[] {
  const { activeIndex, xValues } = useChart();
  if (activeIndex === null) {
    return [];
  }
  const x = xValues[activeIndex];
  if (!(x instanceof Date)) {
    return [];
  }
  const key = dayKey(x);
  return items.filter((m) => dayKey(m.date) === key);
}

export interface MarkerTooltipContentProps {
  className?: string;
  /** Markers to list, usually from `useActiveMarkers`. Shows two, then "+N more". */
  markers: ChartMarker[];
}

/** The markers of a day as tooltip rows: icon, title and description. */
export function MarkerTooltipContent({
  markers,
  className,
}: MarkerTooltipContentProps) {
  const messages = useAnnotationMessages();
  if (markers.length === 0) {
    return null;
  }
  const shown = markers.slice(0, MAX_TOOLTIP_ITEMS);
  const rest = markers.length - shown.length;
  return (
    <div
      data-slot="chart-marker-tooltip"
      className={cn(
        "mt-2 flex flex-col gap-1.5 border-border border-t pt-2",
        className,
      )}
    >
      {shown.map((m) => (
        <div key={m.title} className="flex items-start gap-2 text-xs">
          <span
            aria-hidden="true"
            className="mt-px flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3.5"
          >
            {m.icon}
          </span>
          {m.content ?? (
            <span className="flex min-w-0 flex-col">
              <span className="font-medium text-popover-foreground">
                {m.title}
              </span>
              {m.description ? (
                <span className="text-muted-foreground">{m.description}</span>
              ) : null}
            </span>
          )}
        </div>
      ))}
      {rest > 0 && (
        <p className="text-muted-foreground text-xs">
          {messages.markerMore(rest)}
        </p>
      )}
    </div>
  );
}

interface MarkerGroup {
  key: string;
  markers: ChartMarker[];
  x: number;
}

function groupMarkers(
  chart: CartesianChartContextValue,
  items: ChartMarker[],
): MarkerGroup[] {
  const map = new Map<string, MarkerGroup>();
  for (const m of items) {
    const key = dayKey(m.date);
    const existing = map.get(key);
    if (existing) {
      existing.markers.push(m);
    } else {
      // Band scales place the column of that day; continuous scales the date itself.
      const index = chart.xValues.findIndex(
        (value) => value instanceof Date && dayKey(value) === key,
      );
      const x =
        index === -1 ? categoryPixelOf(chart, m.date) : chart.categoryAt(index);
      map.set(key, { key, markers: [m], x });
    }
  }
  return [...map.values()].filter(
    (g) => Number.isFinite(g.x) && g.x >= 0 && g.x <= chart.innerWidth,
  );
}

function badgeStyle(
  marker: ChartMarker | undefined,
  size: number,
): React.CSSProperties {
  const base: React.CSSProperties = { height: size, width: size };
  if (!marker?.color) {
    return base;
  }
  return {
    ...base,
    backgroundColor: `color-mix(in oklab, ${chartColorAlpha(marker.color, 0.16)}, ${CHART_CHROME.surface})`,
    borderColor: chartColorVar(marker.color),
    color: chartColorVar(marker.color),
  };
}

const BADGE_CLASS =
  "state-transition relative flex shrink-0 pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:-translate-1/2 pointer-coarse:after:size-(--sui-control) items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs outline-none [&_svg]:size-3.5";

/** One badge as a link, a button, or a focusable element that only shows its tooltip. */
function MarkerBadge({
  marker,
  size,
  label,
  className,
  style,
  ...rest
}: {
  marker: ChartMarker;
  size: number;
  label: string;
} & Omit<React.HTMLAttributes<HTMLElement>, "children">) {
  const common = {
    ...rest,
    "aria-label": label,
    className: cn(BADGE_CLASS, CHART_FOCUS_RING, className),
    "data-slot": "chart-marker",
    style: { ...badgeStyle(marker, size), ...style },
  };
  if (marker.href) {
    return (
      <a
        {...common}
        href={marker.href}
        target={marker.target ?? "_self"}
        rel={marker.target === "_blank" ? "noopener noreferrer" : undefined}
        onClick={marker.onClick}
      >
        <span aria-hidden="true">{marker.icon}</span>
      </a>
    );
  }
  return (
    <button type="button" {...common} onClick={marker.onClick}>
      <span aria-hidden="true">{marker.icon}</span>
    </button>
  );
}

function MarkerGroupView({
  group,
  size,
  chart,
  order,
  animate,
}: {
  group: MarkerGroup;
  size: number;
  chart: CartesianChartContextValue;
  order: number;
  animate: boolean;
}) {
  const messages = useAnnotationMessages();
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const reduced = useChartReducedMotion();
  const left = chart.margin.left + group.x;
  const top = chart.margin.top - BADGE_GAP - size / 2;
  const single = group.markers.length === 1;
  const [first] = group.markers;
  const label = single
    ? [first.title, first.description].filter(Boolean).join(". ")
    : messages.markerGroup(
        group.markers.length,
        group.markers.map((m) => m.title).join(", "),
      );
  const close = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!rootRef.current?.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  };
  const enter =
    animate && !reduced
      ? {
          animate: { opacity: 1, scale: 1 },
          initial: { opacity: 0, scale: 0.95 },
        }
      : {};
  const transition = {
    bounce: 0.1,
    delay: animate && !reduced ? staggerDelay(order, 0.05) : 0,
    duration: 0.3,
    type: "spring" as const,
  };
  // Fan: badges on an arc above the group, spread over 120 degrees.
  const fan = group.markers.map((m, i) => {
    const n = group.markers.length;
    const angle = n === 1 ? -90 : -150 + (120 * i) / (n - 1);
    const r = size * FAN_RADIUS;
    return {
      dx: Math.cos((angle * Math.PI) / 180) * r,
      dy: Math.sin((angle * Math.PI) / 180) * r,
      marker: m,
    };
  });

  return (
    <motion.div
      ref={rootRef}
      data-slot="chart-marker-group"
      data-count={group.markers.length}
      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left, top }}
      {...enter}
      transition={transition}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={close}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      {single ? (
        <MarkerBadge marker={first} size={size} label={label} />
      ) : (
        <button
          type="button"
          aria-label={label}
          aria-expanded={open}
          data-slot="chart-marker"
          className={cn(BADGE_CLASS, CHART_FOCUS_RING, "relative")}
          style={{ ...badgeStyle(first, size) }}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{first.icon}</span>
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 font-semibold text-[10px] text-on-brand tabular-nums leading-4"
          >
            {group.markers.length}
          </span>
        </button>
      )}
      {!single &&
        open &&
        fan.map(({ marker, dx, dy }, i) => (
          <motion.div
            key={marker.title}
            className="absolute top-1/2 left-1/2"
            initial={reduced ? false : { opacity: 0, x: "-50%", y: "-50%" }}
            animate={{
              opacity: 1,
              x: `calc(-50% + ${dx}px)`,
              y: `calc(-50% + ${dy}px)`,
            }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    bounce: 0.15,
                    delay: staggerDelay(i, MARKER_STAGGER),
                    duration: 0.3,
                    type: "spring",
                  }
            }
          >
            <MarkerBadge
              marker={marker}
              size={size}
              label={[marker.title, marker.description]
                .filter(Boolean)
                .join(". ")}
            />
          </motion.div>
        ))}
      {single && open ? (
        <div
          role="presentation"
          className="overlay-surface absolute top-full left-1/2 z-10 mt-2 w-max max-w-56 -translate-x-1/2 rounded-md bg-popover px-3 py-2 text-popover-foreground"
        >
          <MarkerTooltipContent
            markers={group.markers}
            className="mt-0 border-t-0 pt-0"
          />
        </div>
      ) : null}
    </motion.div>
  );
}

function ChartMarkersImpl({
  items,
  size = 28,
  showLines = true,
  animate = true,
}: ChartMarkersProps) {
  const chart = useChart();
  const revealed = useRevealed(chart);
  const groups = groupMarkers(chart, items);
  const active =
    chart.activeIndex === null ? null : chart.xValues[chart.activeIndex];
  const activeKey = active instanceof Date ? dayKey(active) : null;
  if (chart.orientation !== "vertical" || groups.length === 0) {
    return null;
  }
  return (
    <g data-slot="chart-markers">
      {showLines
        ? groups.map((g) => (
            <line
              key={g.key}
              data-mark="marker-line"
              x1={g.x}
              x2={g.x}
              y1={-BADGE_GAP}
              y2={chart.innerHeight}
              stroke={CHART_CHROME.label}
              strokeOpacity={activeKey === g.key ? 0.9 : 0.45}
              strokeDasharray="4 4"
              pointerEvents="none"
            />
          ))
        : null}
      {chart.overlay &&
        (revealed || !animate) &&
        createPortal(
          <div
            data-slot="chart-markers-layer"
            className="pointer-events-none absolute inset-0"
          >
            {groups.map((g, i) => (
              <MarkerGroupView
                key={g.key}
                group={g}
                size={size}
                chart={chart}
                order={i}
                animate={animate}
              />
            ))}
          </div>,
          chart.overlay,
        )}
    </g>
  );
}

/**
 * Icon badges above the plot at each marker's date, with a dashed guide down through the chart. Markers on the same
 * day share a badge with a count that fans out on hover, focus or click. Badges are links or buttons, above the
 * crosshair, and reachable with Tab.
 */
export const ChartMarkers = withChartRole(ChartMarkersImpl, {});
