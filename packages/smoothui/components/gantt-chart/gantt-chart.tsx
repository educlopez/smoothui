"use client";

import {
  CHART_FOCUS_RING,
  type ChartA11yProps,
  ChartLiveRegion,
  ChartMessagesProvider,
  ChartState,
  type ChartStatusProps,
  ChartSummary,
  flattenChartChildren,
  nextIndexForKey,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartLocale,
  useChartMotion,
  useRevealProgress,
  useTweenedNumbers,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { MotionConfig, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  type GanttConfig,
  type GanttConnectState,
  type GanttContextValue,
  type GanttHover,
  type GanttLayer,
  GanttLayerProvider,
  GanttProvider,
  GanttRowProvider,
  type GanttSelection,
  isGanttPart,
} from "./gantt-context";
import { GanttFillDefs, ganttKinds, resolveGanttPaint } from "./gantt-fill";
import {
  type GanttWeekDay,
  ganttLocaleWeekStart,
  useMergedRefs,
} from "./gantt-locale";
import { type GanttMessagesInput, useGanttMessages } from "./gantt-messages";
import {
  GANTT_SCALE_NAMES,
  type GanttDateInput,
  type GanttFieldKeys,
  type GanttRow,
  type GanttScaleName,
  type GanttSegment,
  ganttDateAt,
  ganttScaleViewport,
  ganttSegmentProgress,
  ganttZoomRange,
  normalizeGanttRows,
  parseGanttDate,
} from "./gantt-scale";

/**
 * Props of `GanttChart`. Tasks as bars on a timeline, with phases, progress, dependencies, a Today marker, zoom
 * presets, panning and an accessible task grid. Use it when each item has a start and an end and the question is when
 * work happens and what waits for what.
 */
export interface GanttChartProps<T extends object = Record<string, unknown>>
  extends
    Omit<React.ComponentProps<"div">, "children" | "defaultValue">,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages">,
    GanttFieldKeys {
  /** Play the intro (rows wipe in, staggered). Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** Bar height in pixels. Defaults to 20. */
  barHeight?: number;
  /** Most height of the rows area in pixels; rows scroll under fixed axes. */
  bodyHeight?: number;
  /** The scrolling rows element, for a virtualizer. */
  bodyRef?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
  /** Segment `kind` to its fill and label. */
  config?: GanttConfig;
  /** Rows: one bar (`start` / `end`) or several phases (`segments`) each. */
  data: T[];
  defaultRevealed?: boolean;
  /** Zoom preset, uncontrolled. Defaults to `month`. */
  defaultScale?: GanttScaleName;
  defaultSelected?: GanttSelection | null;
  /** SVG definitions (`ChartDitherPattern`, `PatternPreset`, gradients) for fills such as `GanttBars fill="url(#id)"`.
   * Rendered once in the chart's background SVG; ids are global to the page, so the bars can point at them. */
  defs?: React.ReactNode;
  /** Dim every kind but this one. */
  highlightedKind?: string | null;
  /** BCP 47 locale of every date and number. Defaults to the browser language, `en-US` on the server. */
  locale?: string;
  /** Replaces any of the English strings, shared (`chart`, `loading`...) or of the Gantt (`ganttTask`...). */
  messages?: GanttMessagesInput;
  onRevealedChange?: (revealed: boolean) => void;
  onScaleChange?: (scale: GanttScaleName) => void;
  onSelectedChange?: (selection: GanttSelection | null) => void;
  /** Drag, trackpad, Shift + wheel and keyboard panning, and Ctrl + wheel zoom. Defaults to true. */
  pannable?: boolean;
  /** Today reveal (the previous period added on the left), controlled. */
  revealed?: boolean;
  /** Row height in pixels. Defaults to 44. */
  rowHeight?: number;
  /** Render only rows `[start, end)`. The plot stays sized for every row. */
  rowWindow?: { start: number; end: number };
  /** Zoom preset, controlled. */
  scale?: GanttScaleName;
  /** Scales offered to `GanttScaleToggle`. Defaults to all four. */
  scales?: GanttScaleName[];
  /** Click a bar, or press Enter on it, to select it. Defaults to true. */
  selectable?: boolean;
  /** Selected bar, controlled. */
  selected?: GanttSelection | null;
  /** The day the chart treats as today. Without it the browser's local day is used once known (a sized placeholder
   * renders until then, so server and client agree). */
  today?: GanttDateInput;
  /** First day of the week for week ticks, 0 = Sunday. Defaults to the week data of the locale. */
  weekStartsOn?: GanttWeekDay;
}

const LONG_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

interface RegionContribution {
  height: number;
  region: "axis-top" | "axis-bottom";
}

type RegionReader = (
  props: Record<string, unknown>,
) => RegionContribution | null;

function readRegion(element: React.ReactElement): RegionContribution | null {
  const reader = (element.type as { ganttRegion?: RegionReader }).ganttRegion;
  return reader ? reader(element.props as Record<string, unknown>) : null;
}

function readLabelsWidth(element: React.ReactElement): number | null {
  const reader = (
    element.type as {
      ganttLabelsWidth?: (props: Record<string, unknown>) => number;
    }
  ).ganttLabelsWidth;
  return reader ? reader(element.props as Record<string, unknown>) : null;
}

function useControllable<V>(
  value: V | undefined,
  defaultValue: V,
  onChange?: (value: V) => void,
) {
  const [inner, setInner] = React.useState<V>(defaultValue);
  const current = value === undefined ? inner : value;
  const set = React.useCallback(
    (next: V) => {
      if (value === undefined) {
        setInner(next);
      }
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

/** The browser's local day, known only after mount so the server render does not guess a timezone. */
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function dateFormatFor(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = dateFormats.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    dateFormats.set(key, formatter);
  }
  return formatter;
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

const unsubscribeFromNothing = () => undefined;
const subscribeToNothing = () => unsubscribeFromNothing;
const readLocalDayKey = () => dayKey(new Date());
const readServerDayKey = () => null;

function useLocalToday(fixed: GanttDateInput | undefined): Date | null {
  const fixedDate = React.useMemo(() => parseGanttDate(fixed ?? null), [fixed]);
  // The server snapshot is null, so hydration keeps the server markup and the local day arrives on the client.
  const localKey = React.useSyncExternalStore(
    subscribeToNothing,
    readLocalDayKey,
    readServerDayKey,
  );
  const key = fixedDate ? dayKey(fixedDate) : (localKey ?? "");
  return React.useMemo(() => {
    if (!key) {
      return null;
    }
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month, day);
  }, [key]);
}

/**
 * A Gantt chart: rows of bars on a timeline, with phases, progress, dependencies, a Today marker, zoom presets,
 * panning and an accessible task grid. Compose it from `GanttLabels`, `GanttAxis`, `GanttGrid`, `GanttBars`,
 * `GanttDependencies`, `GanttToday`, `GanttTooltip` and the rest; leave out what you do not need.
 */
export function GanttChart<T extends object = Record<string, unknown>>({
  messages,
  ...props
}: GanttChartProps<T>) {
  return (
    <ChartMessagesProvider messages={messages}>
      <GanttChartPlot<T> {...props} />
    </ChartMessagesProvider>
  );
}

function GanttChartPlot<T extends object = Record<string, unknown>>({
  data,
  config = {},
  defs,
  today: todayProp,
  scale: scaleProp,
  defaultScale = "month",
  onScaleChange,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  scales = GANTT_SCALE_NAMES,
  rowHeight = 44,
  barHeight = 20,
  highlightedKind = null,
  animate = true,
  bodyHeight,
  bodyRef,
  rowWindow: rowWindowProp,
  pannable = true,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  selectable = true,
  weekStartsOn: weekStartsOnProp,
  locale: localeProp,
  idKey,
  nameKey,
  startKey,
  endKey,
  segmentsKey,
  progressKey,
  dependenciesKey,
  parentKey,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: Omit<GanttChartProps<T>, "messages">) {
  const messages = useGanttMessages();
  const locale = useChartLocale(localeProp);
  const weekStartsOn = weekStartsOnProp ?? ganttLocaleWeekStart(locale);
  const format = useChartFormat({ locale });
  const chartMotion = useChartMotion();
  const reducedMotion = useReducedMotion() === true;
  const motion = React.useMemo(
    () =>
      reducedMotion && !chartMotion.reduced
        ? { ...chartMotion, reduced: true }
        : chartMotion,
    [chartMotion, reducedMotion],
  );
  const chartId = useChartId("gantt");
  const today = useLocalToday(todayProp);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const mergedBodyRef = useMergedRefs(scrollRef, bodyRef);
  const { width } = useChartDimensions(containerRef, { height: 1 });

  const [scale, setScaleState] = useControllable(
    scaleProp,
    defaultScale,
    onScaleChange,
  );
  const [revealed, setRevealedState] = useControllable(
    revealedProp,
    defaultRevealed,
    onRevealedChange,
  );
  const [selected, setSelected] = useControllable<GanttSelection | null>(
    selectedProp,
    defaultSelected,
    onSelectedChange,
  );
  const [custom, setCustom] = React.useState<{
    start: number;
    end: number;
  } | null>(null);
  const [instant, setInstant] = React.useState(false);
  const [hover, setHover] = React.useState<GanttHover | null>(null);
  const [active, setActive] = React.useState<{
    row: number;
    segment: number;
  } | null>(null);
  const [connect, setConnect] = React.useState<GanttConnectState | null>(null);

  const fieldKeys = {
    dependenciesKey,
    endKey,
    idKey,
    nameKey,
    parentKey,
    progressKey,
    segmentsKey,
    startKey,
  };
  const _fieldKey = JSON.stringify(fieldKeys);
  const rows = React.useMemo(
    () =>
      today
        ? (normalizeGanttRows(data, today, fieldKeys) as unknown as GanttRow[])
        : [],
    [data, today, fieldKeys],
  );
  const rowById = React.useMemo(
    () => new Map(rows.map((r) => [r.id, r])),
    [rows],
  );
  const kinds = React.useMemo(
    () =>
      ganttKinds(
        config,
        rows.flatMap((r) => r.segments.map((s) => s.kind)),
      ),
    [config, rows],
  );
  const paintFor = React.useCallback(
    (kind: string | undefined) =>
      resolveGanttPaint(config, kinds, kind, chartId),
    [config, kinds, chartId],
  );

  // Children: Gantt parts go through the layers, anything else renders once above the chart.
  const elements = flattenChartChildren(children);
  const parts = elements.filter(isGanttPart);
  const others = elements.filter((el) => !isGanttPart(el));
  let topHeight = 0;
  let bottomHeight = 0;
  let labelsWidth = 0;
  for (const el of parts) {
    const region = readRegion(el);
    if (region?.region === "axis-top") {
      topHeight = Math.max(topHeight, region.height);
    }
    if (region?.region === "axis-bottom") {
      bottomHeight = Math.max(bottomHeight, region.height);
    }
    const w = readLabelsWidth(el);
    if (w !== null) {
      labelsWidth = Math.max(labelsWidth, w);
    }
  }
  const hasDatePill = parts.some((el) => {
    const reader = (
      el.type as { ganttDatePill?: (props: Record<string, unknown>) => boolean }
    ).ganttDatePill;
    return reader ? reader(el.props as Record<string, unknown>) : false;
  });
  labelsWidth = Math.min(labelsWidth, Math.max(0, width - 120));
  const plotWidth = Math.max(0, width - labelsWidth);

  // The visible range: the scale's own range, or the one a pan or zoom left.
  const base = React.useMemo(
    () =>
      today
        ? ganttScaleViewport(scale, revealed, today)
        : { end: 28, start: 0 },
    [scale, revealed, today],
  );
  const bounds = React.useMemo(() => {
    let lo = Math.min(0, base.start);
    let hi = Math.max(0, base.end);
    for (const r of rows) {
      if (!r.segments.length) {
        continue;
      }
      lo = Math.min(lo, r.startDay);
      if (Number.isFinite(r.endDay)) {
        hi = Math.max(hi, r.endDay);
      } else {
        hi = Math.max(hi, r.startDay + 1);
      }
    }
    return { hi: hi + 7, lo: lo - 7 };
  }, [rows, base]);
  const clampView = React.useCallback(
    (v: { start: number; end: number }) => {
      const span = v.end - v.start;
      const a = bounds.lo;
      const b = bounds.hi - span;
      const start = Math.min(Math.max(v.start, Math.min(a, b)), Math.max(a, b));
      return { end: start + span, start };
    },
    [bounds],
  );
  const target = custom ?? base;
  const tweened = useTweenedNumbers(
    [target.start, target.end],
    instant ? { ...motion.replace, duration: 0 } : motion.replace,
  );
  const view = React.useMemo(
    () => ({
      end: tweened[1] ?? target.end,
      start: tweened[0] ?? target.start,
    }),
    [tweened, target],
  );
  const viewRef = React.useRef(view);
  React.useLayoutEffect(() => {
    viewRef.current = view;
  }, [view]);
  const span = Math.max(1e-6, view.end - view.start);
  const dayWidth = plotWidth / span;
  const x = React.useCallback(
    (day: number) => ((day - view.start) / span) * plotWidth,
    [view.start, span, plotWidth],
  );
  const horizon = React.useMemo(
    () => ({ end: Math.ceil(view.end) + 2, start: Math.floor(view.start) - 2 }),
    [view.start, view.end],
  );

  const setScale = React.useCallback(
    (next: GanttScaleName) => {
      setCustom(null);
      setInstant(false);
      setScaleState(next);
    },
    [setScaleState],
  );
  const setRevealed = React.useCallback(
    (next: boolean) => {
      setCustom(null);
      setInstant(false);
      setRevealedState(next);
    },
    [setRevealedState],
  );
  const resetView = React.useCallback(() => {
    setCustom(null);
    setInstant(false);
  }, []);
  const moveTo = React.useCallback(
    (next: { start: number; end: number }, gesture: boolean) => {
      setInstant(gesture);
      setCustom(clampView(next));
    },
    [clampView],
  );
  const panBy = React.useCallback(
    (days: number) => {
      if (!pannable) {
        return;
      }
      moveTo({ end: view.end + days, start: view.start + days }, true);
    },
    [pannable, moveTo, view],
  );

  // Rows rendered.
  const rowWindow = React.useMemo(() => {
    const start = Math.max(0, Math.min(rows.length, rowWindowProp?.start ?? 0));
    const end = Math.max(
      start,
      Math.min(rows.length, rowWindowProp?.end ?? rows.length),
    );
    return { end, start };
  }, [rows.length, rowWindowProp?.start, rowWindowProp?.end]);
  const rowsHeight = rows.length * rowHeight;

  const revealProgress = useRevealProgress(
    motion.reveal,
    animate && status === "ready" && today !== null,
  );
  const rowProgress = React.useCallback(
    (index: number) => {
      if (revealProgress >= 1) {
        return 1;
      }
      const k = Math.min(10, Math.max(0, index - rowWindow.start));
      return Math.min(1, Math.max(0, (revealProgress - 0.05 * k) / 0.5));
    },
    [revealProgress, rowWindow.start],
  );

  const formatDate = React.useCallback(
    (
      date: Date,
      options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
    ) => dateFormatFor(locale, options).format(date),
    [locale],
  );

  const segmentEdges = React.useCallback(
    (row: GanttRow, segment: GanttSegment, gap = 3) => {
      const prev = row.segments[segment.index - 1];
      const next = row.segments[segment.index + 1];
      const x0 =
        x(segment.startDay) +
        (prev && prev.endDay === segment.startDay ? gap / 2 : 0);
      const x1 = Number.isFinite(segment.endDay)
        ? x(segment.endDay) -
          (next && next.startDay === segment.endDay ? gap / 2 : 0)
        : Math.max(plotWidth, x(segment.startDay)) + 48;
      return { x0, x1: Math.max(x0 + 1, x1) };
    },
    [x, plotWidth],
  );

  const dateAt = React.useCallback(
    (day: number) => (today ? ganttDateAt(day, today) : new Date()),
    [today],
  );

  const context: GanttContextValue | null = today
    ? {
        active,
        barHeight,
        chartId,
        config,
        connect,
        dateAt,
        dayWidth,
        descriptionId: (index) => `${chartId}-desc-${index}`,
        format,
        formatDate,
        hasDatePill,
        highlightedKind,
        horizon,
        hover,
        kinds,
        labelsWidth,
        messages,
        motion,
        paintFor,
        panBy,
        pannable,
        plotWidth,
        resetView,
        revealed,
        revealProgress,
        rowById,
        rowClipId: (index) => `${chartId}-row-${index}`,
        rowHeight,
        rowProgress,
        rows,
        rowsHeight,
        rowWindow,
        scale,
        scales,
        segmentEdges,
        selectable,
        selected,
        setConnect,
        setHover,
        setRevealed,
        setScale,
        setSelected,
        targetDayWidth: plotWidth / Math.max(1e-6, target.end - target.start),
        today,
        view,
        viewMoved: custom !== null,
        weekStartsOn,
        x,
      }
    : null;

  // Pointer: hover, drag to pan, click empty plot to clear the selection.
  const drag = React.useRef<{
    x: number;
    view: { start: number; end: number };
    moved: boolean;
    id: number;
  } | null>(null);
  const suppressClick = React.useRef(false);
  const pointFromEvent = (event: { clientX: number; clientY: number }) => {
    const grid = gridRef.current;
    if (!grid) {
      return null;
    }
    const rect = grid.getBoundingClientRect();
    return {
      px: event.clientX - rect.left - labelsWidth,
      py: event.clientY - rect.top,
    };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const point = pointFromEvent(event);
    if (!point) {
      return;
    }
    const d = drag.current;
    if (d && d.id === event.pointerId) {
      const dx = event.clientX - d.x;
      if (Math.abs(dx) > 3) {
        d.moved = true;
      }
      if (d.moved && dayWidth > 0) {
        moveTo(
          {
            end: d.view.end - dx / dayWidth,
            start: d.view.start - dx / dayWidth,
          },
          true,
        );
      }
    }
    const row = Math.floor(point.py / rowHeight);
    if (point.px < 0 || point.px > plotWidth || row < 0 || row >= rows.length) {
      if (hover) {
        setHover(null);
      }
      return;
    }
    setHover({
      day: view.start + point.px / Math.max(dayWidth, 1e-6),
      row,
      x: point.px,
    });
  };
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pannable || event.button !== 0) {
      return;
    }
    if ((event.target as Element).closest?.("[data-gantt-control]")) {
      return;
    }
    const point = pointFromEvent(event);
    if (!point || point.px < 0) {
      return;
    }
    drag.current = {
      id: event.pointerId,
      moved: false,
      view: viewRef.current,
      x: event.clientX,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const cancelled = event.type === "pointercancel";
    if (cancelled || event.pointerType === "touch") {
      setHover(null);
    }
    const d = drag.current;
    if (d && d.id === event.pointerId) {
      suppressClick.current = d.moved && !cancelled;
      drag.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
  };
  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      event.stopPropagation();
      event.preventDefault();
    }
  };
  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!(event.target as Element).closest?.("[data-gantt-bar]")) {
      setSelected(null);
    }
  };

  // Wheel: horizontal or Shift scroll pans, Ctrl or Cmd scroll zooms. Native listener so it can prevent the page scroll.
  const wheelState = React.useRef({ dayWidth, labelsWidth, moveTo, pannable });
  React.useLayoutEffect(() => {
    wheelState.current = { dayWidth, labelsWidth, moveTo, pannable };
  }, [pannable, dayWidth, labelsWidth, moveTo]);
  React.useEffect(() => {
    const grid = gridRef.current;
    if (!grid) {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      const s = wheelState.current;
      if (!s.pannable || s.dayWidth <= 0) {
        return;
      }
      const v = viewRef.current;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const rect = grid.getBoundingClientRect();
        const pivot =
          v.start + (event.clientX - rect.left - s.labelsWidth) / s.dayWidth;
        const factor = Math.exp(
          Math.max(-0.5, Math.min(0.5, event.deltaY * 0.01)),
        );
        s.moveTo(ganttZoomRange(v, factor, pivot), true);
        return;
      }
      let horizontal = event.shiftKey ? event.deltaY : 0;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        horizontal = event.deltaX;
      }
      if (!horizontal) {
        return;
      }
      event.preventDefault();
      const days = horizontal / s.dayWidth;
      s.moveTo({ end: v.end + days, start: v.start + days }, true);
    };
    grid.addEventListener("wheel", onWheel, { passive: false });
    return () => grid.removeEventListener("wheel", onWheel);
  }, []);

  // Keyboard: arrows move between tasks and phases, Enter selects, Shift + arrows and Page keys pan.
  const keepInView = (rowIndex: number, segmentIndex: number) => {
    const scroller = scrollRef.current;
    if (scroller && bodyHeight !== undefined) {
      const top = rowIndex * rowHeight;
      if (top < scroller.scrollTop) {
        scroller.scrollTop = top;
      } else if (top + rowHeight > scroller.scrollTop + bodyHeight) {
        scroller.scrollTop = top + rowHeight - bodyHeight;
      }
    }
    const segment = rows[rowIndex]?.segments[segmentIndex];
    if (!(segment && pannable)) {
      return;
    }
    const v = viewRef.current;
    const end = Number.isFinite(segment.endDay)
      ? segment.endDay
      : segment.startDay + 1;
    if (end <= v.start || segment.startDay >= v.end) {
      const lead = (v.end - v.start) * 0.15;
      moveTo(
        {
          end: segment.startDay - lead + (v.end - v.start),
          start: segment.startDay - lead,
        },
        false,
      );
    }
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    const v = viewRef.current;
    if (
      pannable &&
      event.shiftKey &&
      (event.key === "ArrowLeft" || event.key === "ArrowRight")
    ) {
      event.preventDefault();
      panBy(event.key === "ArrowLeft" ? -7 : 7);
      return;
    }
    if (pannable && (event.key === "PageUp" || event.key === "PageDown")) {
      event.preventDefault();
      panBy((event.key === "PageUp" ? -1 : 1) * (v.end - v.start));
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!rows.length) {
        return;
      }
      event.preventDefault();
      const current = active ?? { row: 0, segment: 0 };
      const count = rows[current.row]?.segments.length ?? 0;
      const next = active
        ? Math.max(
            0,
            Math.min(
              count - 1,
              current.segment + (event.key === "ArrowRight" ? 1 : -1),
            ),
          )
        : 0;
      setActive({ row: current.row, segment: Math.max(0, next) });
      keepInView(current.row, next);
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && active) {
      event.preventDefault();
      const row = rows[active.row];
      if (selectable && row?.segments[active.segment]) {
        setSelected({ rowId: row.id, segment: active.segment });
      }
      return;
    }
    if (event.key === "Escape" && selected) {
      event.preventDefault();
      setSelected(null);
      return;
    }
    const next = nextIndexForKey(
      event.key,
      active?.row ?? null,
      rows.length,
      "vertical",
    );
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    if (next === null) {
      setActive(null);
      return;
    }
    const segment = Math.min(
      active?.segment ?? 0,
      Math.max(0, (rows[next]?.segments.length ?? 1) - 1),
    );
    setActive({ row: next, segment });
    keepInView(next, segment);
  };

  // Announcement of the bar the keyboard is on.
  const percent = React.useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: 0,
        style: "percent",
      }),
    [locale],
  );
  const describeSegment = React.useCallback(
    (row: GanttRow, segment: GanttSegment | undefined) => {
      if (!(segment && today)) {
        return row.name;
      }
      const start = formatDate(segment.start, LONG_DATE);
      const end = Number.isFinite(segment.endDay)
        ? formatDate(ganttDateAt(segment.endDay - 1, today), LONG_DATE)
        : messages.ganttOngoing;
      const progress = ganttSegmentProgress(row, segment);
      const isSelected =
        selected?.rowId === row.id && selected.segment === segment.index;
      const kindLabel = segment.kind ? paintFor(segment.kind).label : undefined;
      return messages.ganttTask({
        kind: kindLabel,
        name: row.name,
        progress:
          progress === undefined
            ? undefined
            : messages.ganttProgress(percent.format(progress)),
        range: messages.ganttRange(start, end),
        selected: isSelected,
      });
    },
    [today, formatDate, messages, selected, paintFor, percent],
  );
  const announcement =
    active && rows[active.row]
      ? describeSegment(
          rows[active.row],
          rows[active.row].segments[active.segment],
        )
      : "";

  // Successors of each row, for the accessible descriptions.
  const successors = React.useMemo(() => {
    const map = new Map<string, string[]>();
    for (const r of rows) {
      for (const dep of r.dependencies) {
        if (dep.id === r.id) {
          continue;
        }
        const list = map.get(dep.id) ?? [];
        list.push(r.name);
        map.set(dep.id, list);
      }
    }
    return map;
  }, [rows]);
  const list = React.useMemo(
    () => new Intl.ListFormat(locale, { type: "conjunction" }),
    [locale],
  );
  const descriptionOf = (row: GanttRow) => {
    const before = row.dependencies
      .filter((d) => d.id !== row.id)
      .map((d) => rowById.get(d.id)?.name)
      .filter((n): n is string => Boolean(n));
    const after = successors.get(row.id) ?? [];
    return [
      before.length ? messages.ganttDependsOn(list.format(before)) : "",
      after.length ? messages.ganttBlocks(list.format(after)) : "",
    ]
      .filter(Boolean)
      .join(" ");
  };

  const layer = (name: GanttLayer) => (
    <GanttLayerProvider value={name}>
      {parts.map((el, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: parts are the root's children in their given order.
        <React.Fragment key={i}>{el}</React.Fragment>
      ))}
    </GanttLayerProvider>
  );

  const visibleBody =
    bodyHeight === undefined
      ? Math.max(rowsHeight, rowHeight)
      : Math.min(bodyHeight, Math.max(rowsHeight, rowHeight));
  const stateHeight =
    topHeight +
    (bodyHeight ?? Math.max(4, rows.length || data.length) * rowHeight) +
    bottomHeight;
  const tree = rows.some((r) => r.level > 1);
  const label = ariaLabel ?? messages.ganttTasks;
  const summaryId = `${chartId}-summary`;
  const hintId = `${chartId}-hint`;
  const activeCellId = active ? `${chartId}-cell-${active.row}` : undefined;

  let content: React.ReactNode;
  if (status !== "ready") {
    content = (
      <div style={{ height: stateHeight }}>
        <ChartState
          status={status}
          onRetry={onRetry}
          aria-label={status === "loading" ? loadingLabel : undefined}
        />
      </div>
    );
  } else if (context) {
    content = (
      <GanttProvider value={context}>
        {topHeight > 0 ? (
          <div
            data-slot="gantt-axis-top"
            className="relative"
            style={{ height: topHeight, marginLeft: labelsWidth }}
          >
            {layer("axis-top")}
          </div>
        ) : null}
        <div
          ref={mergedBodyRef}
          data-slot="gantt-body"
          className={cn(
            "relative",
            bodyHeight !== undefined && "overflow-y-auto overscroll-contain",
          )}
          style={{ maxHeight: bodyHeight }}
        >
          <div
            ref={gridRef}
            role={tree ? "treegrid" : "grid"}
            aria-label={label}
            aria-rowcount={rows.length}
            aria-colcount={2}
            aria-describedby={[summary ? summaryId : null, hintId]
              .filter(Boolean)
              .join(" ")}
            aria-activedescendant={activeCellId}
            aria-multiselectable={false}
            tabIndex={rows.length ? 0 : undefined}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}
            onPointerMove={onPointerMove}
            onPointerDown={onPointerDown}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={() => setHover(null)}
            onClickCapture={onClickCapture}
            onClick={onClick}
            className={cn(
              "relative select-none rounded-md",
              pannable && "cursor-grab active:cursor-grabbing",
              CHART_FOCUS_RING,
            )}
            style={{
              height: Math.max(rowsHeight, rowHeight),
              touchAction: pannable ? "pan-y" : undefined,
            }}
          >
            <svg
              data-slot="gantt-background"
              aria-hidden="true"
              width={plotWidth}
              height={Math.max(rowsHeight, rowHeight)}
              className="pointer-events-none absolute top-0 block"
              style={{ left: labelsWidth }}
            >
              <GanttFillDefs config={config} kinds={kinds} idPrefix={chartId} />
              {defs ? <defs data-slot="gantt-defs">{defs}</defs> : null}
              <rect
                data-slot="gantt-plot"
                x={0}
                y={0}
                width={plotWidth}
                height={Math.max(rowsHeight, rowHeight)}
                fill="none"
              />
              {layer("background")}
            </svg>
            {rows.slice(rowWindow.start, rowWindow.end).map((row) => {
              const description = descriptionOf(row);
              const rowSelected = selected?.rowId === row.id;
              const progress = rowProgress(row.index);
              return (
                // biome-ignore lint/a11y/useFocusableInteractive: the grid owns focus and points at cells with aria-activedescendant.
                <div
                  key={row.id}
                  role="row"
                  aria-rowindex={row.index + 1}
                  aria-level={tree ? row.level : undefined}
                  aria-selected={selectable ? rowSelected : undefined}
                  data-row={row.index}
                  className="absolute inset-x-0 flex"
                  style={{ height: rowHeight, top: row.index * rowHeight }}
                >
                  <GanttRowProvider value={row}>
                    {/* biome-ignore lint/a11y/useFocusableInteractive: the grid owns focus and points at cells with aria-activedescendant. */}
                    <div
                      role="rowheader"
                      aria-colindex={1}
                      className={cn(
                        "flex min-w-0 items-center",
                        labelsWidth === 0 && "sr-only",
                      )}
                      style={{ width: labelsWidth || undefined }}
                    >
                      {labelsWidth ? layer("label") : row.name}
                    </div>
                    {/* biome-ignore lint/a11y/useFocusableInteractive: the grid owns focus and points at cells with aria-activedescendant. */}
                    <div
                      id={`${chartId}-cell-${row.index}`}
                      role="gridcell"
                      aria-colindex={2}
                      aria-label={describeSegment(
                        row,
                        row.segments[
                          active?.row === row.index ? active.segment : 0
                        ],
                      )}
                      aria-describedby={
                        description
                          ? context.descriptionId(row.index)
                          : undefined
                      }
                      aria-selected={selectable ? rowSelected : undefined}
                      className="relative"
                      style={{ width: plotWidth }}
                    >
                      <svg
                        width={plotWidth}
                        height={rowHeight}
                        aria-hidden="true"
                        className="block overflow-hidden"
                      >
                        <defs>
                          <clipPath id={context.rowClipId(row.index)}>
                            <rect
                              x={-labelsWidth}
                              y={0}
                              width={(plotWidth + labelsWidth) * progress}
                              height={rowHeight}
                            />
                          </clipPath>
                        </defs>
                        <g clipPath={`url(#${context.rowClipId(row.index)})`}>
                          {layer("row")}
                        </g>
                      </svg>
                      {description ? (
                        <span
                          id={context.descriptionId(row.index)}
                          className="sr-only"
                        >
                          {description}
                        </span>
                      ) : null}
                    </div>
                  </GanttRowProvider>
                </div>
              );
            })}
            <svg
              data-slot="gantt-foreground"
              aria-hidden="true"
              width={plotWidth}
              height={Math.max(rowsHeight, rowHeight)}
              className="pointer-events-none absolute top-0 block overflow-visible"
              style={{ left: labelsWidth }}
            >
              <rect
                x={0}
                y={0}
                width={plotWidth}
                height={Math.max(rowsHeight, rowHeight)}
                fill="none"
              />
              {layer("foreground")}
            </svg>
            <div
              data-slot="gantt-overlay"
              className="pointer-events-none absolute inset-y-0 right-0"
              style={{ left: labelsWidth }}
            >
              {layer("overlay")}
            </div>
          </div>
        </div>
        {bottomHeight > 0 ? (
          <div
            data-slot="gantt-axis-bottom"
            className="relative"
            style={{ height: bottomHeight, marginLeft: labelsWidth }}
          >
            {layer("axis-bottom")}
          </div>
        ) : null}
        <p id={hintId} className="sr-only">
          {messages.ganttKeyboardHint}
        </p>
        <ChartLiveRegion>{announcement}</ChartLiveRegion>
      </GanttProvider>
    );
  } else {
    content = (
      <div
        data-slot="gantt-placeholder"
        aria-busy="true"
        style={{ height: topHeight + visibleBody + bottomHeight }}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        data-slot="chart"
        data-chart="gantt"
        data-status={status}
        className={cn("relative flex w-full flex-col gap-3", className)}
      >
        <ChartSummary id={summaryId}>{summary}</ChartSummary>
        {context && status === "ready" ? (
          <GanttProvider value={context}>
            {layer("header")}
            {others}
          </GanttProvider>
        ) : (
          others
        )}
        <div ref={containerRef} className="relative w-full">
          {content}
        </div>
      </div>
    </MotionConfig>
  );
}

export default GanttChart;
