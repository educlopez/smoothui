"use client";

import { CHART_CHROME } from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { motion as m, useReducedMotion } from "motion/react";
import * as React from "react";
import { ganttPart, useGantt, useGanttLayer } from "./gantt-context";
import { GanttSwatch } from "./gantt-fill";
import {
  type GanttRow,
  type GanttSegment,
  ganttDateAt,
  ganttSegmentProgress,
} from "./gantt-scale";

/** What a custom tooltip `content` receives. */
export interface GanttTooltipPoint<T = Record<string, unknown>> {
  /** The day under the pointer, or the segment's start for the keyboard. */
  date: Date;
  row: GanttRow<T>;
  /** The segment under the pointer or the keyboard, if any. */
  segment: GanttSegment | null;
}

export interface GanttTooltipProps<T = Record<string, unknown>> {
  /** Ease the crosshair and pill between days; false snaps to each day. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Replaces the panel's content. */
  content?: (point: GanttTooltipPoint<T>) => React.ReactNode;
  /** `solid` (foreground pill) or `outline`. Defaults to `solid`. */
  datePillVariant?: "solid" | "outline";
  /** The panel beside the row. Defaults to true. */
  showBubble?: boolean;
  /** Vertical line at the hovered day. Defaults to true. */
  showCrosshair?: boolean;
  /** Date pill on the bottom axis. Defaults to true. */
  showDatePill?: boolean;
}

const PANEL_WIDTH = 208;

function usePoint() {
  const chart = useGantt();
  const { hover, active, rows, dateAt } = chart;
  return React.useMemo(() => {
    if (active && rows[active.row]) {
      const row = rows[active.row];
      const segment = row.segments[active.segment] ?? null;
      return {
        date: segment ? segment.start : dateAt(0),
        pointer: false,
        row,
        segment,
        x: null as number | null,
      };
    }
    if (!(hover && rows[hover.row])) {
      return null;
    }
    const row = rows[hover.row];
    const segment =
      row.segments.find(
        (s) => hover.day >= s.startDay && hover.day < s.endDay,
      ) ?? null;
    return {
      date: dateAt(Math.floor(hover.day)),
      pointer: true,
      row,
      segment,
      x: hover.x,
    };
  }, [hover, active, rows, dateAt]);
}

function GanttTooltipImpl<T = Record<string, unknown>>({
  content,
  showCrosshair = true,
  showDatePill = true,
  showBubble = true,
  datePillVariant = "solid",
  animate = true,
  className,
}: GanttTooltipProps<T>) {
  const layer = useGanttLayer();
  const chart = useGantt();
  const point = usePoint();
  const reducedMotion = useReducedMotion() === true;
  if (
    !point ||
    (layer !== "foreground" && layer !== "axis-bottom" && layer !== "overlay")
  ) {
    return null;
  }
  const {
    rowsHeight,
    rowHeight,
    plotWidth,
    x,
    motion,
    formatDate,
    today,
    paintFor,
    messages,
    hover,
  } = chart;
  const transition =
    animate && !reducedMotion
      ? { duration: motion.tooltip.duration, ease: motion.tooltip.ease }
      : { duration: 0 };
  const dayX = hover ? x(Math.floor(hover.day)) + chart.dayWidth / 2 : null;

  if (layer === "foreground") {
    if (!(showCrosshair && point.pointer) || dayX === null) {
      return null;
    }
    return (
      <m.line
        data-slot="gantt-crosshair"
        initial={false}
        animate={{ x: dayX }}
        transition={transition}
        x1={0}
        x2={0}
        y1={0}
        y2={rowsHeight}
        stroke={CHART_CHROME.crosshair}
        strokeWidth={1}
      />
    );
  }
  if (layer === "axis-bottom") {
    if (!(showDatePill && point.pointer) || dayX === null) {
      return null;
    }
    return (
      <m.div
        data-slot="gantt-date-pill"
        aria-hidden="true"
        initial={false}
        animate={{ x: dayX }}
        transition={transition}
        className={cn(
          "pointer-events-none absolute top-1 left-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-medium text-xs tabular-nums",
          datePillVariant === "solid"
            ? "bg-foreground text-background"
            : "border border-border bg-card text-foreground",
        )}
      >
        {formatDate(point.date, {
          day: "numeric",
          month: "short",
          weekday: "short",
        })}
      </m.div>
    );
  }
  if (!showBubble) {
    return null;
  }
  const { row, segment } = point;
  const segmentEdges = segment ? chart.segmentEdges(row, segment) : null;
  const anchorX =
    point.x ?? (segmentEdges ? Math.max(0, segmentEdges.x0) : x(row.startDay));
  const left = Math.min(
    Math.max(0, anchorX + 12),
    Math.max(-chart.labelsWidth, plotWidth - PANEL_WIDTH),
  );
  const below = (row.index + 1) * rowHeight;
  const top =
    below + 96 > rowsHeight && row.index > 1
      ? row.index * rowHeight - 4
      : below + 4;
  const above = top < below;
  const progress = segment ? ganttSegmentProgress(row, segment) : undefined;
  const percent =
    progress === undefined
      ? undefined
      : new Intl.NumberFormat(chart.format.locale, { style: "percent" }).format(
          progress,
        );
  const paint = segment ? paintFor(segment.kind) : null;
  const panel = content ? (
    content({ date: point.date, row: row as unknown as GanttRow<T>, segment })
  ) : (
    <>
      <p className="mb-1 truncate font-medium text-foreground text-xs">
        {row.name}
      </p>
      {segment ? (
        <ul className="flex flex-col gap-1 text-xs">
          {paint?.label ? (
            <li className="flex items-center gap-2">
              <GanttSwatch kind={segment.kind ?? "default"} size={10} />
              <span className="text-muted-foreground">{paint.label}</span>
            </li>
          ) : null}
          <li className="text-muted-foreground tabular-nums">
            {messages.ganttRange(
              formatDate(segment.start),
              Number.isFinite(segment.endDay)
                ? formatDate(ganttDateAt(segment.endDay - 1, today))
                : messages.ganttOngoing,
            )}
          </li>
          {percent ? (
            <li className="font-medium tabular-nums">
              {messages.ganttProgress(percent)}
            </li>
          ) : null}
        </ul>
      ) : null}
    </>
  );
  return (
    <m.div
      data-slot="gantt-tooltip-panel"
      style={{ maxWidth: plotWidth + chart.labelsWidth }}
      aria-hidden="true"
      initial={false}
      animate={{ opacity: 1, x: left, y: top }}
      transition={transition}
      className={cn(
        "overlay-surface pointer-events-none absolute top-0 left-0 z-10 w-52 rounded-md bg-popover px-3 py-2 text-popover-foreground",
        above && "-translate-y-full",
        className,
      )}
    >
      {panel}
    </m.div>
  );
}

/** The hover and keyboard tooltip: a crosshair, a date pill on the bottom axis, and a panel beside the row. */
export const GanttTooltip = Object.assign(
  ganttPart<GanttTooltipProps>(GanttTooltipImpl),
  {
    ganttDatePill: (props: Record<string, unknown>) =>
      props.showDatePill !== false,
  },
) as (<T = Record<string, unknown>>(
  props: GanttTooltipProps<T>,
) => React.ReactNode) & {
  ganttDatePill: (props: Record<string, unknown>) => boolean;
};
