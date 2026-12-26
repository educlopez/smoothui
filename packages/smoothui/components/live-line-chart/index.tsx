"use client";

import {
  type ChartA11yProps,
  type ChartFormatProps,
  type ChartMargin,
  type ChartMessagesInput,
  ChartMessagesProvider,
  ChartState,
  type ChartStatusProps,
  ChartSummary,
  flattenChartChildren,
  parseAspectRatio,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMessages,
  useChartMotion,
  useInView,
} from "@repo/smoothui/components/chart";
import {
  type ScatterFamilyMessages,
  useScatterFamilyMessages,
} from "@repo/smoothui/components/scatter-chart";
import { cn } from "@repo/smoothui-utils";
import { scaleLinear } from "d3-scale";
import { Pause, Play } from "lucide-react";
import { MotionConfig, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  type LiveChartPartRole,
  type LiveLineChartContextValue,
  LiveLineChartProvider,
  type LiveLinePoint,
  type LiveMomentum,
} from "./live-line-context";

/**
 * A line that scrolls as new points arrive, with its own grid and axes, a pause control and the latest value announced to assistive technology.
 * A stream you watch as it happens: a metric arriving every second or minute. Choose LineChart for data that has already arrived.
 */
export interface LiveLineChartProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    ChartFormatProps,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages"> {
  /** CSS aspect ratio, used when `height` is unset. Defaults to `"2 / 1"`. */
  aspectRatio?: string;
  children?: React.ReactNode;
  /** Streamed readings, oldest first. */
  data: LiveLinePoint[];
  /** Key of the value in each reading. Defaults to `value`. */
  dataKey?: string;
  /** Paused on first render, when uncontrolled. Defaults to false. */
  defaultPaused?: boolean;
  /** A tighter value range, so small moves read larger. Defaults to false. */
  exaggerate?: boolean;
  /** Fixed height in pixels. Wins over `aspectRatio`. */
  height?: number;
  /** How fast the value range and the tip follow new data, 0–1 per frame. Defaults to 0.08. */
  lerpSpeed?: number;
  /** Space around the plot. Unset sides are computed from the parts the chart has. */
  margin?: Partial<ChartMargin>;
  /** Replaces any of the English strings: the shared chart ones plus `livePause`, `livePlay` and `liveLatest`. */
  messages?: ChartMessagesInput & Partial<ScatterFamilyMessages>;
  /** Space between the tip and the right edge, in x-tick units. Defaults to 0. */
  nowOffsetUnits?: number;
  /** Number of x ticks across the window. Defaults to 5. */
  numXTicks?: number;
  /** Called by the pause button. */
  onPausedChange?: (paused: boolean) => void;
  /** Freeze the scrolling, when controlled. New data can still arrive. */
  paused?: boolean;
  /** Show the pause button. Defaults to true; turn it off only when the page offers its own control. */
  showPauseButton?: boolean;
  /** The latest value; the tip glides toward it. */
  value: number;
  /** Visible time window in seconds. Defaults to 30. */
  window?: number;
}

function partRole(element: React.ReactElement): LiveChartPartRole | undefined {
  return (element.type as { liveRole?: LiveChartPartRole })?.liveRole;
}

const PULSE_SECONDS = 1.6;
const LABEL_CHAR_WIDTH = 7;
const BADGE_SPACE = 64;

function readingValue(point: LiveLinePoint, key: string): number | null {
  const v = point[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Value range of the readings inside the window plus the tip, padded. */
function targetDomain(
  data: LiveLinePoint[],
  key: string,
  from: number,
  tip: number,
  exaggerate: boolean,
): [number, number] {
  let lo = Number.isFinite(tip) ? tip : 0;
  let hi = lo;
  for (const point of data) {
    if (point.time < from) {
      continue;
    }
    const v = readingValue(point, key);
    if (v === null) {
      continue;
    }
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const range = hi - lo || Math.abs(hi) * 0.1 || 1;
  const pad = range * (exaggerate ? 0.05 : 0.2);
  return [lo - pad, hi + pad];
}

/** A small pause/play toggle for the stream. Its name says what pressing it does next (WCAG 2.2.2). */
function LivePauseButton({
  paused,
  label,
  onClick,
}: {
  paused: boolean;
  label: string;
  onClick: () => void;
}) {
  const Icon = paused ? Play : Pause;
  return (
    <button
      aria-label={label}
      className="focus-ring state-transition absolute top-0 right-0 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground outline-none before:absolute before:-inset-1 before:content-[''] hover:text-foreground"
      data-slot="live-pause-button"
      onClick={onClick}
      type="button"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}

/**
 * A line for data that keeps arriving: a sliding time window, a tip that glides to the latest value, an optional
 * pulsing dot and value badge. The moving line is the content, so the chart offers a pause button, stops when it is off
 * screen, and holds still under reduced motion (it then steps with each new reading).
 */
export function LiveLineChart({
  data,
  value,
  dataKey = "value",
  window: windowSeconds = 30,
  numXTicks = 5,
  nowOffsetUnits = 0,
  exaggerate = false,
  lerpSpeed = 0.08,
  margin: marginProp,
  height,
  aspectRatio = "2 / 1",
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  showPauseButton = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  messages: messagesProp,
  valueFormat,
  formatValue,
  xFormat,
  formatX,
  className,
  style,
  children,
  "aria-label": ariaLabel,
  ...props
}: LiveLineChartProps) {
  const baseMessages = useChartMessages();
  const chartLabel = messagesProp?.chart ?? baseMessages.chart;
  const messages = useScatterFamilyMessages(messagesProp);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { width, height: measuredHeight } = useChartDimensions(containerRef, {
    aspectRatio: parseAspectRatio(aspectRatio),
    height,
  });
  const motion = useChartMotion();
  // The stream is endless motion: it holds still under reduced motion, off screen and while paused.
  const reduced = useReducedMotion() === true || motion.reduced;
  const inView = useInView(containerRef);
  const format = useChartFormat({
    formatValue,
    formatX,
    valueFormat,
    xFormat: xFormat ?? {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    },
  });
  const chartId = useChartId("live-line");
  const summaryId = `${chartId}-summary`;
  const latestId = `${chartId}-latest`;
  const [overlay, setOverlay] = React.useState<HTMLDivElement | null>(null);

  const [innerPaused, setInnerPaused] = React.useState(defaultPaused);
  const paused = pausedProp ?? innerPaused;
  const setPaused = (next: boolean) => {
    if (pausedProp === undefined) {
      setInnerPaused(next);
    }
    onPausedChange?.(next);
  };
  const running = !(paused || reduced) && inView && status === "ready";

  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const lastTime = rows.at(-1)?.time ?? 0;
  const tickUnit = windowSeconds / Math.max(1, numXTicks);

  // The animated frame: the moment at the tip, the value range and the tip value, each gliding toward its target.
  const [frame, setFrame] = React.useState(() => {
    const [lo, hi] = targetDomain(
      rows,
      dataKey,
      lastTime - windowSeconds,
      value,
      exaggerate,
    );
    return { display: value, hi, lo, now: lastTime, phase: 0 };
  });
  const latest = React.useRef({
    dataKey,
    exaggerate,
    lerpSpeed,
    rows,
    value,
    windowSeconds,
  });
  React.useLayoutEffect(() => {
    latest.current = {
      dataKey,
      exaggerate,
      lerpSpeed,
      rows,
      value,
      windowSeconds,
    };
  }, [rows, value, dataKey, windowSeconds, exaggerate, lerpSpeed]);

  React.useEffect(() => {
    if (!running) {
      return;
    }
    let handle = 0;
    const started = performance.now();
    const step = (time: number) => {
      const l = latest.current;
      const now = Date.now() / 1000;
      const k = Math.min(1, Math.max(0, l.lerpSpeed));
      setFrame((prev) => {
        const display = prev.display + (l.value - prev.display) * k;
        const [lo, hi] = targetDomain(
          l.rows,
          l.dataKey,
          now - l.windowSeconds,
          display,
          l.exaggerate,
        );
        return {
          display,
          hi: prev.hi + (hi - prev.hi) * k,
          lo: prev.lo + (lo - prev.lo) * k,
          now,
          phase: (((time - started) / 1000) % PULSE_SECONDS) / PULSE_SECONDS,
        };
      });
      handle = requestAnimationFrame(step);
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [running]);

  // Still (paused, off screen, reduced motion): the tip holds; under reduced motion it steps with each reading.
  const stepping = !running && reduced;
  const now = stepping ? lastTime : frame.now;
  const displayValue = stepping ? value : frame.display;
  const [lo, hi] = running
    ? [frame.lo, frame.hi]
    : targetDomain(
        rows,
        dataKey,
        now - windowSeconds,
        displayValue,
        exaggerate,
      );

  const elements = flattenChartChildren(children);
  const roles = elements.map(partRole);
  const lineWithBadge = elements.some(
    (el) =>
      partRole(el) === "line" &&
      (el.props as { badge?: boolean }).badge !== false,
  );
  const yAxis = elements.find((el) => partRole(el) === "y-axis");
  const yPosition =
    (yAxis?.props as { position?: "left" | "right" } | undefined)?.position ??
    "left";
  const yTickWidth = React.useMemo(() => {
    const ticks = scaleLinear().domain([lo, hi]).ticks(5);
    const longest = ticks.reduce(
      (max, t) => Math.max(max, format.tick(t).length),
      1,
    );
    return longest * LABEL_CHAR_WIDTH + 10;
  }, [lo, hi, format]);
  const margin: ChartMargin = {
    bottom: marginProp?.bottom ?? 8 + (roles.includes("x-axis") ? 24 : 0),
    left:
      marginProp?.left ?? 8 + (yAxis && yPosition === "left" ? yTickWidth : 0),
    right:
      marginProp?.right ??
      12 +
        (lineWithBadge ? BADGE_SPACE : 0) +
        (yAxis && yPosition === "right" ? yTickWidth : 0),
    top: marginProp?.top ?? 12,
  };
  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const innerHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);
  const xScale = scaleLinear()
    .domain([now - windowSeconds, now + nowOffsetUnits * tickUnit])
    .range([0, innerWidth]);
  const yScale = scaleLinear().domain([lo, hi]).range([innerHeight, 0]);

  // Momentum: the latest value against the reading about a tenth of the window earlier.
  const momentum: LiveMomentum = React.useMemo(() => {
    if (rows.length < 2) {
      return "flat";
    }
    const back = lastTime - Math.max(1, windowSeconds / 10);
    let earlier: number | null = null;
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      if (rows[i].time <= back) {
        earlier = readingValue(rows[i], dataKey);
        break;
      }
    }
    if (earlier === null) {
      earlier = readingValue(rows[0], dataKey);
    }
    if (earlier === null) {
      return "flat";
    }
    const threshold = (hi - lo) * 0.02;
    const diff = value - earlier;
    if (diff > threshold) {
      return "up";
    }
    return diff < -threshold ? "down" : "flat";
  }, [rows, lastTime, windowSeconds, dataKey, value, hi, lo]);

  const context: LiveLineChartContextValue = {
    chartId,
    data: rows,
    dataKey,
    displayValue,
    format,
    height: measuredHeight,
    innerHeight,
    innerWidth,
    margin,
    momentum,
    now,
    overlay,
    pulsePhase: running ? frame.phase : null,
    running,
    tickUnit,
    width,
    window: windowSeconds,
    xScale,
    yScale,
  };

  let liveState: "still" | "paused" | "offscreen" | "running" = "running";
  if (reduced) {
    liveState = "still";
  } else if (paused) {
    liveState = "paused";
  } else if (!inView) {
    liveState = "offscreen";
  }

  return (
    <MotionConfig reducedMotion="user">
      <ChartMessagesProvider messages={messagesProp}>
        <LiveLineChartProvider value={context}>
          <div
            {...props}
            data-slot="chart"
            data-chart="live-line-chart"
            data-status={status}
            data-live={liveState}
            className={cn("relative flex w-full flex-col gap-3", className)}
            style={{ ...style }}
          >
            <ChartSummary id={summaryId}>{summary}</ChartSummary>
            <div
              ref={containerRef}
              className="relative w-full"
              style={{
                aspectRatio: height === undefined ? aspectRatio : undefined,
                height,
              }}
            >
              {status === "ready" ? (
                <>
                  <div
                    role="img"
                    aria-label={ariaLabel ?? chartLabel}
                    aria-describedby={
                      summary ? `${summaryId} ${latestId}` : latestId
                    }
                    className="absolute inset-0"
                  >
                    <svg
                      width={width}
                      height={measuredHeight}
                      className="block overflow-visible"
                      aria-hidden="true"
                    >
                      <defs>
                        <clipPath id={`${chartId}-plot`}>
                          <rect
                            x={0}
                            y={-margin.top}
                            width={innerWidth}
                            height={innerHeight + margin.top + margin.bottom}
                          />
                        </clipPath>
                      </defs>
                      <g transform={`translate(${margin.left},${margin.top})`}>
                        {elements.map((el, i) =>
                          React.cloneElement(el, {
                            key: el.key ?? `live-part-${i}`,
                          }),
                        )}
                      </g>
                    </svg>
                    <div
                      ref={setOverlay}
                      data-slot="chart-overlay"
                      className="pointer-events-none absolute inset-0"
                    />
                    {/* Inside role="img" its text is presentational: the description link is what exposes it. */}
                    <p id={latestId} className="sr-only">
                      {messages.liveLatest(format.value(value))}
                    </p>
                  </div>
                  {showPauseButton && !reduced ? (
                    <LivePauseButton
                      label={paused ? messages.livePlay : messages.livePause}
                      onClick={() => setPaused(!paused)}
                      paused={paused}
                    />
                  ) : null}
                </>
              ) : (
                <ChartState
                  status={status}
                  onRetry={onRetry}
                  shape="line"
                  aria-label={status === "loading" ? loadingLabel : undefined}
                />
              )}
            </div>
          </div>
        </LiveLineChartProvider>
      </ChartMessagesProvider>
    </MotionConfig>
  );
}

// Parts of the family, so one install brings the whole chart.
export type {
  LiveChartPartRole,
  LiveLineChartContextValue,
  LiveLinePoint,
  LiveMomentum,
} from "./live-line-context";
export { useLiveLineChart } from "./live-line-context";
export type {
  LiveGridProps,
  LiveLineProps,
  LiveMomentumColors,
  LiveXAxisProps,
  LiveYAxisProps,
} from "./live-line-parts";
export { LiveGrid, LiveLine, LiveXAxis, LiveYAxis } from "./live-line-parts";

export default LiveLineChart;
