"use client";

import { CHART_CHROME } from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import {
  type GanttPaint,
  ganttPart,
  useGantt,
  useGanttLayer,
  useGanttRow,
} from "./gantt-context";
import {
  type GanttRow,
  type GanttSegment,
  ganttDateAt,
  ganttDayOffset,
  ganttSegmentProgress,
  parseGanttDate,
} from "./gantt-scale";

export interface GanttBarsProps<T = Record<string, unknown>> {
  /** Fade the other rows while one is hovered. Defaults to true. */
  dimOnHover?: boolean;
  /** Label right of the bar. */
  endLabel?: boolean | ((row: GanttRow<T>) => React.ReactNode);
  /** Paint of the segments instead of their kind's fill, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset` passed to `GanttChart defs`. A function picks one per segment; `undefined` keeps the kind's
   * fill. Replaces the kind's pattern overlay where it applies. */
  fill?:
    | string
    | ((segment: GanttSegment, row: GanttRow<T>) => string | undefined);
  /** Gap between adjacent segments in pixels. Defaults to 3. */
  gap?: number;
  /** Thin marks inside segments (renewals, milestones). */
  notches?: (row: GanttRow<T>) => (Date | string | number)[];
  /** Opacity of the part not yet done. Defaults to 0.35. */
  progressRemainingOpacity?: number;
  /** Segment corner radius in pixels. Defaults to 5. */
  radius?: number;
  /** Content inside a segment. */
  segmentLabel?: (segment: GanttSegment, row: GanttRow<T>) => React.ReactNode;
  /** Draw `progress` from the data. Defaults to true. */
  showProgress?: boolean;
  /** Label left of the bar: the start date, or your own content. Defaults to true. */
  startLabel?: boolean | ((row: GanttRow<T>) => React.ReactNode);
  /** Rounded track hugging each row's bars. Defaults to true. */
  track?: boolean;
  /** Track padding in pixels; track radius is `radius` plus this. Defaults to 4. */
  trackPadding?: number;
}

/** A kind's paint with its fill swapped for a custom one (dither, pattern), or unchanged without one. */
function withCustomFill(
  paint: GanttPaint,
  fill: string | undefined,
): GanttPaint {
  return fill
    ? { ...paint, fill, fillOpacity: 1, patternFill: undefined }
    : paint;
}

const LABEL_GAP = 6;
const PILL_WIDTH = 148;

function BarLabel({
  x,
  y,
  anchor,
  children,
}: {
  x: number;
  y: number;
  anchor: "start" | "end";
  children: React.ReactNode;
}) {
  if (typeof children === "string" || typeof children === "number") {
    return (
      <text
        x={x}
        y={y}
        dy="0.35em"
        textAnchor={anchor}
        fill={CHART_CHROME.label}
        className="text-xs tabular-nums"
      >
        {children}
      </text>
    );
  }
  const width = 120;
  return (
    <foreignObject
      x={anchor === "end" ? x - width : x}
      y={y - 10}
      width={width}
      height={20}
    >
      <div
        className={cn(
          "flex h-full items-center text-muted-foreground text-xs",
          anchor === "end" && "justify-end",
        )}
      >
        {children}
      </div>
    </foreignObject>
  );
}

function GanttBarsImpl<T = Record<string, unknown>>({
  track = true,
  trackPadding = 4,
  radius = 5,
  gap = 3,
  dimOnHover = true,
  startLabel = true,
  endLabel,
  segmentLabel,
  notches,
  showProgress = true,
  progressRemainingOpacity = 0.35,
  fill,
}: GanttBarsProps<T>) {
  const layer = useGanttLayer();
  const row = useGanttRow();
  const chart = useGantt();
  if (layer !== "row" || !row) {
    return null;
  }
  const typedRow = row as unknown as GanttRow<T>;
  const {
    rowHeight,
    barHeight,
    plotWidth,
    view,
    hover,
    highlightedKind,
    selected,
    setSelected,
    selectable,
    paintFor,
    formatDate,
    today,
    active,
    segmentEdges,
    x,
  } = chart;
  if (!row.segments.length) {
    return null;
  }
  const y = (rowHeight - barHeight) / 2;
  const centre = rowHeight / 2;
  const edges = row.segments.map((s) => segmentEdges(row, s, gap));
  const left = Math.min(...edges.map((e) => e.x0));
  const right = Math.max(...edges.map((e) => e.x1));
  const dimmed = dimOnHover && hover !== null && hover.row !== row.index;
  const lastFinite = [...row.segments]
    .reverse()
    .find((s) => Number.isFinite(s.endDay));
  const allBefore = row.segments.every(
    (s) => Number.isFinite(s.endDay) && s.endDay <= view.start,
  );
  const allAfter = row.segments.every((s) => s.startDay >= view.end);
  const notchDays = notches
    ? notches(typedRow)
        .map((d) => parseGanttDate(d))
        .filter((d): d is Date => d !== null)
        .map((d) => ganttDayOffset(d, today))
    : [];

  const rangeText = () => {
    const [first] = row.segments;
    const endText = lastFinite
      ? formatDate(ganttDateAt(lastFinite.endDay - 1, today))
      : "…";
    return `${formatDate(first.start)} – ${endText}`;
  };

  if (allBefore || allAfter) {
    return (
      <g data-slot="gantt-offscreen" opacity={dimmed ? 0.45 : 1}>
        <foreignObject
          x={allBefore ? 4 : plotWidth - PILL_WIDTH - 4}
          y={centre - 10}
          width={PILL_WIDTH}
          height={20}
        >
          <div
            className={cn(
              "flex h-full items-center",
              allAfter && "justify-end",
            )}
          >
            <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full border border-border bg-card px-1.5 text-muted-foreground text-xs tabular-nums">
              {allBefore ? (
                <ChevronLeft aria-hidden="true" className="size-3" />
              ) : null}
              {rangeText()}
              {allAfter ? (
                <ChevronRight aria-hidden="true" className="size-3" />
              ) : null}
            </span>
          </div>
        </foreignObject>
      </g>
    );
  }

  let startContent: React.ReactNode = null;
  if (startLabel === true) {
    startContent = formatDate(row.segments[0].start);
  } else if (typeof startLabel === "function") {
    startContent = startLabel(typedRow);
  }
  let endContent: React.ReactNode = null;
  if (endLabel === true && lastFinite) {
    endContent = formatDate(ganttDateAt(lastFinite.endDay - 1, today));
  } else if (typeof endLabel === "function") {
    endContent = endLabel(typedRow);
  }

  return (
    <g
      data-series="gantt-row"
      data-row-id={row.id}
      opacity={dimmed ? 0.45 : 1}
      className="transition-opacity duration-200 ease-out"
    >
      {track ? (
        <rect
          data-slot="gantt-track"
          x={left - trackPadding}
          y={y - trackPadding}
          width={right - left + trackPadding * 2}
          height={barHeight + trackPadding * 2}
          rx={radius + trackPadding}
          fill={CHART_CHROME.track}
          fillOpacity={0.6}
        />
      ) : null}
      {startContent !== null &&
      startContent !== undefined &&
      startContent !== false ? (
        <BarLabel
          x={left - (track ? trackPadding : 0) - LABEL_GAP}
          y={centre}
          anchor="end"
        >
          {startContent}
        </BarLabel>
      ) : null}
      {endContent !== null &&
      endContent !== undefined &&
      endContent !== false ? (
        <BarLabel
          x={right + (track ? trackPadding : 0) + LABEL_GAP}
          y={centre}
          anchor="start"
        >
          {endContent}
        </BarLabel>
      ) : null}
      {row.segments.map((segment, i) => {
        const { x0, x1 } = edges[i];
        const w = x1 - x0;
        const paint = withCustomFill(
          paintFor(segment.kind),
          typeof fill === "function" ? fill(segment, typedRow) : fill,
        );
        const progress = showProgress
          ? ganttSegmentProgress(row, segment)
          : undefined;
        const isSelected =
          selected?.rowId === row.id && selected.segment === segment.index;
        const isActive =
          active?.row === row.index && active.segment === segment.index;
        const kindDimmed =
          highlightedKind !== null &&
          (segment.kind ?? "default") !== highlightedKind;
        const remaining = progress === undefined ? 1 : progressRemainingOpacity;
        const select = (event: React.MouseEvent) => {
          if (!selectable) {
            return;
          }
          event.stopPropagation();
          setSelected({ rowId: row.id, segment: segment.index });
        };
        const label = segmentLabel?.(segment, typedRow);
        return (
          <g
            key={segment.index}
            data-mark="gantt-bar"
            data-gantt-bar=""
            data-kind={segment.kind ?? "default"}
            data-selected={isSelected || undefined}
            opacity={kindDimmed ? 0.25 : 1}
            onClick={select}
            className={cn(
              selectable && "cursor-pointer",
              "transition-opacity duration-200 ease-out",
              paint.className,
            )}
          >
            <rect
              data-slot="gantt-segment"
              x={x0}
              y={y}
              width={w}
              height={barHeight}
              rx={radius}
              fill={paint.fill}
              fillOpacity={paint.fillOpacity * remaining}
            />
            {paint.patternFill ? (
              <rect
                x={x0}
                y={y}
                width={w}
                height={barHeight}
                rx={radius}
                fill={paint.patternFill}
                opacity={remaining}
              />
            ) : null}
            {progress !== undefined && progress > 0 ? (
              <g data-mark="gantt-progress" data-progress={progress}>
                <rect
                  x={x0}
                  y={y}
                  width={w * progress}
                  height={barHeight}
                  rx={radius}
                  fill={paint.fill}
                  fillOpacity={paint.fillOpacity}
                />
                {paint.patternFill ? (
                  <rect
                    x={x0}
                    y={y}
                    width={w * progress}
                    height={barHeight}
                    rx={radius}
                    fill={paint.patternFill}
                  />
                ) : null}
              </g>
            ) : null}
            {paint.stroke ? (
              <rect
                x={x0 + 0.5}
                y={y + 0.5}
                width={Math.max(0, w - 1)}
                height={barHeight - 1}
                rx={radius}
                fill="none"
                stroke={paint.stroke}
                strokeDasharray={paint.strokeDasharray}
              />
            ) : null}
            {notchDays
              .filter((d) => d > segment.startDay && d < segment.endDay)
              .map((d) => (
                <line
                  key={d}
                  data-slot="gantt-notch"
                  x1={x(d)}
                  x2={x(d)}
                  y1={y + 3}
                  y2={y + barHeight - 3}
                  stroke={CHART_CHROME.surface}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  opacity={0.8}
                />
              ))}
            {label !== undefined && label !== null && w > 16 ? (
              <foreignObject x={x0} y={y} width={w} height={barHeight}>
                <div className="flex h-full items-center justify-center overflow-hidden whitespace-nowrap px-1.5 font-medium text-background text-xs">
                  {label}
                </div>
              </foreignObject>
            ) : null}
            {isSelected || isActive ? (
              <rect
                data-slot={isSelected ? "gantt-selected" : "gantt-active"}
                x={x0 - 1.5}
                y={y - 1.5}
                width={w + 3}
                height={barHeight + 3}
                rx={radius + 1.5}
                fill="none"
                stroke={CHART_CHROME.foreground}
                strokeWidth={isSelected ? 1.5 : 1}
                strokeDasharray={isSelected ? undefined : "3 2"}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** The bars of each row: a track, one bar per segment with its fill, progress, notches and labels. */
export const GanttBars = ganttPart(GanttBarsImpl) as <
  T = Record<string, unknown>,
>(
  props: GanttBarsProps<T>,
) => React.ReactNode;
