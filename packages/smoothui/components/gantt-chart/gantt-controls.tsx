"use client";

import { cn } from "@repo/smoothui-utils";
import type * as React from "react";
import { useRef } from "react";
import {
  ganttPart,
  useGanttLayer,
  useGanttRow,
  useOptionalGantt,
} from "./gantt-context";
import { useGanttMessages } from "./gantt-messages";
import {
  GANTT_SCALE_NAMES,
  type GanttRow,
  type GanttScaleName,
} from "./gantt-scale";

export interface GanttLabelsProps<T = Record<string, unknown>> {
  /** Content of each row's cell; gets the normalised row, your object is on `row.datum`. Defaults to the row name. */
  children?: (row: GanttRow<T>) => React.ReactNode;
  /** Heading of the column, on the top axis row. */
  title?: React.ReactNode;
  /** Column width in pixels. Defaults to 232. */
  width?: number;
}

const DEFAULT_LABELS_WIDTH = 232;

function GanttLabelsImpl<T = Record<string, unknown>>({
  title,
  width = DEFAULT_LABELS_WIDTH,
  children,
}: GanttLabelsProps<T>) {
  const layer = useGanttLayer();
  const row = useGanttRow();
  if (layer === "axis-top") {
    if (!title) {
      return null;
    }
    return (
      <div
        data-slot="gantt-labels-title"
        className="absolute top-0 right-full flex h-full items-center px-3 font-medium text-muted-foreground text-xs"
        style={{ width }}
      >
        {title}
      </div>
    );
  }
  if (layer !== "label" || !row) {
    return null;
  }
  const typed = row as unknown as GanttRow<T>;
  const steps = 3 + (row.level - 1) * 4;
  const indent = row.level > 1 ? `calc(var(--spacing) * ${steps})` : undefined;
  return (
    <div
      data-slot="gantt-label-cell"
      className="flex min-w-0 flex-1 flex-col justify-center px-3"
      style={{ paddingInlineStart: indent }}
    >
      {children ? children(typed) : <GanttLabel>{row.name}</GanttLabel>}
    </div>
  );
}

/** The row-header column: one cell per row, aligned with it, and a title on the top axis row. */
export const GanttLabels = Object.assign(
  ganttPart<GanttLabelsProps>(GanttLabelsImpl),
  {
    ganttLabelsWidth: (props: Record<string, unknown>) =>
      typeof props.width === "number" ? props.width : DEFAULT_LABELS_WIDTH,
    ganttRegion: (props: Record<string, unknown>) =>
      props.title ? ({ height: 28, region: "axis-top" } as const) : null,
  }
) as (<T = Record<string, unknown>>(
  props: GanttLabelsProps<T>
) => React.ReactNode) & {
  ganttLabelsWidth: (props: Record<string, unknown>) => number;
};

/** The main line of a label cell. */
export function GanttLabel({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      {...props}
      data-slot="gantt-label"
      className={cn("truncate text-foreground text-sm", className)}
    />
  );
}

/** The second, quieter line of a label cell. */
export function GanttLabelDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      {...props}
      data-slot="gantt-label-description"
      className={cn("truncate text-muted-foreground text-xs", className)}
    />
  );
}

function GanttHeaderImpl({ className, ...props }: React.ComponentProps<"div">) {
  const layer = useGanttLayer();
  if (layer !== "header" && layer !== null) {
    return null;
  }
  return (
    <div
      {...props}
      data-slot="gantt-header"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className
      )}
    />
  );
}

/** A toolbar row above the chart: a title, the scale toggle, a legend. */
export const GanttHeader = ganttPart(GanttHeaderImpl);

export interface GanttScaleToggleProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "children" | "role"
  > {
  /** Text of each scale. Defaults to the default labels. */
  formatLabel?: (scale: GanttScaleName) => string;
  /** Called with the picked scale. Defaults to the chart's `setScale`. */
  onValueChange?: (scale: GanttScaleName) => void;
  /** Scales offered. Defaults to the chart's `scales`, else all four. */
  scales?: GanttScaleName[];
  /** Selected scale. Defaults to the chart's scale. */
  value?: GanttScaleName;
}

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown"]);
const PREVIOUS_KEYS = new Set(["ArrowLeft", "ArrowUp"]);

function GanttScaleToggleImpl({
  value,
  onValueChange,
  scales,
  formatLabel,
  className,
  ...props
}: GanttScaleToggleProps) {
  const layer = useGanttLayer();
  const chart = useOptionalGantt();
  const messages = useGanttMessages();
  const groupRef = useRef<HTMLDivElement>(null);
  if (layer !== null && layer !== "header") {
    return null;
  }
  const list = scales ?? chart?.scales ?? GANTT_SCALE_NAMES;
  const current = value ?? chart?.scale ?? list[0];
  const change = onValueChange ?? chart?.setScale;
  const pick = (index: number) => {
    const next = list[(index + list.length) % list.length];
    change?.(next);
    const buttons =
      groupRef.current?.querySelectorAll<HTMLButtonElement>("[role=radio]");
    buttons?.[(index + list.length) % list.length]?.focus();
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = list.indexOf(current);
    if (NEXT_KEYS.has(event.key)) {
      event.preventDefault();
      pick(index + 1);
    } else if (PREVIOUS_KEYS.has(event.key)) {
      event.preventDefault();
      pick(index - 1);
    }
  };
  return (
    <div
      aria-label={messages.ganttScale}
      role="radiogroup"
      {...props}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5",
        className
      )}
      data-slot="gantt-scale-toggle"
      onKeyDown={onKeyDown}
      ref={groupRef}
    >
      {list.map((scale) => {
        const checked = scale === current;
        return (
          <button
            aria-checked={checked}
            className={cn(
              "focus-ring state-transition relative inline-flex h-7 items-center rounded-full px-3 font-medium text-xs outline-none after:absolute after:inset-x-0 after:-inset-y-1.5",
              checked
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
            key={scale}
            onClick={() => change?.(scale)}
            role="radio"
            tabIndex={checked ? 0 : -1}
            type="button"
          >
            {formatLabel ? formatLabel(scale) : messages.ganttScales[scale]}
          </button>
        );
      })}
    </div>
  );
}

/** Switches the zoom preset; the view slides to the new range. Works inside the chart or, controlled, outside it. */
export const GanttScaleToggle = ganttPart(GanttScaleToggleImpl);
