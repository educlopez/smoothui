"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { nextIndexForKey } from "./chart-a11y";
import { useAnnotationMessages } from "./chart-annotation-shared";
import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";
import {
  type CartesianChartContextValue,
  useChart,
  withChartRole,
} from "./chart-context";
import { useChartId } from "./chart-patterns";

/** A selected range of rows, inclusive. */
export interface ChartSelection {
  active: boolean;
  endIndex: number;
  startIndex: number;
}

type Listener = () => void;

interface SelectionStore {
  listeners: Set<Listener>;
  /** Mounted segment parts, in mount order; the first one owns the pointer layer and the keyboard listener. */
  owners: string[];
  selection: ChartSelection | null;
}

const stores = new Map<string, SelectionStore>();

function storeFor(chartId: string): SelectionStore {
  let store = stores.get(chartId);
  if (!store) {
    store = { listeners: new Set(), owners: [], selection: null };
    stores.set(chartId, store);
  }
  return store;
}

function setSelection(chartId: string, next: ChartSelection | null) {
  const store = storeFor(chartId);
  const prev = store.selection;
  if (
    prev === next ||
    (prev &&
      next &&
      prev.startIndex === next.startIndex &&
      prev.endIndex === next.endIndex)
  ) {
    return;
  }
  store.selection = next;
  for (const l of store.listeners) {
    l();
  }
}

/**
 * The range selected on this chart by dragging across the plot or with Shift and the arrow keys, or null. Call it from
 * a component rendered inside the chart, next to `SegmentBackground` or the segment lines.
 */
export function useChartSelection(): ChartSelection | null {
  const { chartId } = useChart();
  const subscribe = React.useCallback(
    (listener: Listener) => {
      const store = storeFor(chartId);
      store.listeners.add(listener);
      return () => {
        store.listeners.delete(listener);
      };
    },
    [chartId],
  );
  const get = React.useCallback(() => storeFor(chartId).selection, [chartId]);
  return React.useSyncExternalStore(subscribe, get, () => null);
}

/** Registers a segment part; true when it is the one that owns the pointer layer. */
function useSegmentOwner(chartId: string): boolean {
  const token = useChartId("segment-part");
  const [owner, setOwner] = React.useState(false);
  React.useEffect(() => {
    const store = storeFor(chartId);
    store.owners.push(token);
    const update = () => {
      for (const l of store.listeners) {
        l();
      }
    };
    const listener = () => setOwner(store.owners[0] === token);
    store.listeners.add(listener);
    // Notifies every part, this one included, so each learns who owns the pointer layer now.
    update();
    return () => {
      store.owners = store.owners.filter((t) => t !== token);
      store.listeners.delete(listener);
      if (store.owners.length === 0 && store.listeners.size === 0) {
        stores.delete(chartId);
      } else {
        update();
      }
    };
  }, [chartId, token]);
  return owner;
}

function nearestIndex(
  chart: CartesianChartContextValue,
  pixel: number,
): number | null {
  let best: number | null = null;
  let distance = Number.POSITIVE_INFINITY;
  chart.data.forEach((_, i) => {
    const p = chart.categoryAt(i);
    const d = Math.abs(p - pixel);
    if (Number.isFinite(p) && d < distance) {
      distance = d;
      best = i;
    }
  });
  return best;
}

/** Pointer layer over the plot plus the Shift+arrow keyboard selection. Rendered once per chart. */
function SelectionLayer({ chart }: { chart: CartesianChartContextValue }) {
  const messages = useAnnotationMessages();
  const anchorRef = React.useRef<number | null>(null);
  const draggedRef = React.useRef(false);
  const selection = useChartSelection();
  const { chartId, overlay, margin, innerWidth, innerHeight, orientation } =
    chart;
  const vertical = orientation === "vertical";
  const chartRef = React.useRef(chart);
  React.useLayoutEffect(() => {
    chartRef.current = chart;
  }, [chart]);

  // Keyboard: Shift with the arrows extends a range from the point the keyboard was on.
  React.useEffect(() => {
    const surface = overlay?.parentElement;
    if (!surface) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const c = chartRef.current;
      if (event.key === "Escape") {
        setSelection(chartId, null);
        anchorRef.current = null;
        return;
      }
      if (!event.shiftKey) {
        if (
          nextIndexForKey(event.key, c.activeIndex, c.data.length) !== undefined
        ) {
          anchorRef.current = null;
        }
        return;
      }
      const next = nextIndexForKey(
        event.key,
        c.activeIndex,
        c.data.length,
        vertical ? "horizontal" : "vertical",
      );
      if (next === undefined || next === null) {
        return;
      }
      if (anchorRef.current === null) {
        anchorRef.current = c.activeIndex ?? next;
      }
      const a = anchorRef.current;
      setSelection(
        chartId,
        a === next
          ? null
          : {
              active: true,
              endIndex: Math.max(a, next),
              startIndex: Math.min(a, next),
            },
      );
    };
    surface.addEventListener("keydown", onKeyDown);
    return () => surface.removeEventListener("keydown", onKeyDown);
  }, [overlay, chartId, vertical]);

  if (!overlay) {
    return null;
  }
  const pixelOf = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return vertical ? event.clientX - rect.left : event.clientY - rect.top;
  };
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const index = nearestIndex(chart, pixelOf(event));
    event.currentTarget.setPointerCapture?.(event.pointerId);
    anchorRef.current = index;
    draggedRef.current = false;
    chart.setActiveIndex(index);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const index = nearestIndex(chart, pixelOf(event));
    chart.setActiveIndex(index);
    const dragging =
      event.currentTarget.hasPointerCapture?.(event.pointerId) ?? false;
    const a = anchorRef.current;
    if (!dragging || a === null || index === null || index === a) {
      return;
    }
    draggedRef.current = true;
    setSelection(chartId, {
      active: true,
      endIndex: Math.max(a, index),
      startIndex: Math.min(a, index),
    });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!draggedRef.current) {
      setSelection(chartId, null);
    }
    anchorRef.current = null;
  };
  const announcement = selection
    ? messages.segmentSelected(
        chart.format.xLong(chart.xValues[selection.startIndex]),
        chart.format.xLong(chart.xValues[selection.endIndex]),
      )
    : "";

  return createPortal(
    <>
      <div
        data-slot="chart-segment-layer"
        className="pointer-events-auto absolute touch-pan-y select-none"
        style={{
          height: innerHeight,
          left: margin.left,
          top: margin.top,
          width: innerWidth,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={(event) => {
          if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) {
            chart.setActiveIndex(null);
          }
        }}
      />
      <p className="sr-only">{messages.segmentHint}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </>,
    overlay,
  );
}

/** Mounts the shared selection and returns it with the band of pixels it covers. */
function useSegment() {
  const chart = useChart();
  const owner = useSegmentOwner(chart.chartId);
  const selection = useChartSelection();
  const layer = owner ? <SelectionLayer chart={chart} /> : null;
  if (
    !(
      selection?.active &&
      chart.data[selection.startIndex] &&
      chart.data[selection.endIndex]
    )
  ) {
    return { chart, layer, span: null };
  }
  const a = chart.categoryAt(selection.startIndex);
  const b = chart.categoryAt(selection.endIndex);
  return {
    chart,
    layer,
    span:
      Number.isFinite(a) && Number.isFinite(b)
        ? { a: Math.min(a, b), b: Math.max(a, b) }
        : null,
  };
}

/**
 * @description The shaded range of a segment selection on a cartesian chart: Shift with the arrow keys or a drag selects it, and the change is announced.
 * @whenToUse Letting people select a period to compare or to filter by.
 */
export interface SegmentBackgroundProps {
  className?: string;
  /** Role of the selected region. Defaults to `foreground`. */
  fill?: ChartColor;
  /** Opacity of the region. Defaults to 0.06. */
  fillOpacity?: number;
}

function SegmentBackgroundImpl({
  fill = "foreground",
  fillOpacity = 0.06,
  className,
}: SegmentBackgroundProps) {
  const { chart, layer, span } = useSegment();
  const vertical = chart.orientation === "vertical";
  return (
    <g
      data-slot="chart-segment-background"
      className={className}
      pointerEvents="none"
    >
      {span ? (
        <rect
          data-mark="segment-background"
          x={vertical ? span.a : 0}
          y={vertical ? 0 : span.a}
          width={vertical ? span.b - span.a : chart.innerWidth}
          height={vertical ? chart.innerHeight : span.b - span.a}
          fill={chartColorAlpha(fill, fillOpacity)}
        />
      ) : null}
      {layer}
    </g>
  );
}

/**
 * @description A vertical line at one edge of the selected range of a segment selection: SegmentLineFrom at its start, SegmentLineTo at its end.
 * @whenToUse Marking the edges of a segment selection drawn with SegmentBackground.
 */
export interface SegmentLineProps {
  className?: string;
  /** Role of the line. Defaults to `foreground`. */
  stroke?: ChartColor;
  /** Defaults to 1. */
  strokeWidth?: number;
  /** Defaults to `dashed`. */
  variant?: "dashed" | "solid" | "gradient";
}

function SegmentLine({
  edge,
  stroke = "foreground",
  strokeWidth = 1,
  variant = "dashed",
  className,
}: SegmentLineProps & { edge: "from" | "to" }) {
  const { chart, layer, span } = useSegment();
  const id = useChartId("segment-line");
  const vertical = chart.orientation === "vertical";
  let at: number | null = null;
  if (span) {
    at = edge === "from" ? span.a : span.b;
  }
  const paint = chartColorVar(stroke);
  let coords: { x1: number; x2: number; y1: number; y2: number } | null = null;
  if (at !== null) {
    coords = vertical
      ? { x1: at, x2: at, y1: 0, y2: chart.innerHeight }
      : { x1: 0, x2: chart.innerWidth, y1: at, y2: at };
  }
  return (
    <g
      data-slot={`chart-segment-line-${edge}`}
      className={className}
      pointerEvents="none"
    >
      {coords && variant === "gradient" && (
        <defs>
          <linearGradient
            id={`${id}-gradient`}
            gradientUnits="userSpaceOnUse"
            {...coords}
          >
            <stop offset="0" stopColor={paint} stopOpacity={0} />
            <stop offset="0.5" stopColor={paint} stopOpacity={0.8} />
            <stop offset="1" stopColor={paint} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {coords ? (
        <line
          data-mark="segment-line"
          {...coords}
          stroke={variant === "gradient" ? `url(#${id}-gradient)` : paint}
          strokeOpacity={variant === "gradient" ? 1 : 0.6}
          strokeWidth={strokeWidth}
          strokeDasharray={variant === "dashed" ? "4 4" : undefined}
        />
      ) : null}
      {layer}
    </g>
  );
}

function SegmentLineFromImpl(props: SegmentLineProps) {
  return <SegmentLine {...props} edge="from" />;
}

function SegmentLineToImpl(props: SegmentLineProps) {
  return <SegmentLine {...props} edge="to" />;
}

/**
 * Shades the range selected by dragging across the plot (or Shift with the arrow keys). Any of the segment parts turns
 * selection on; use them together or alone.
 */
export const SegmentBackground = withChartRole(SegmentBackgroundImpl, {});
/**
 * A line at the start of the selected range.
 */
export const SegmentLineFrom = withChartRole(SegmentLineFromImpl, {});
/**
 * A line at the end of the selected range.
 */
export const SegmentLineTo = withChartRole(SegmentLineToImpl, {});
