"use client";

import {
  CHART_CHROME,
  type ChartColor,
  type ChartDatum,
  chartColorVar,
  useChart,
  useChartId,
  useInView,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  type BarRect,
  useBarRects,
  useHoverTransition,
  useRowOpacity,
} from "./bar-context";
import { barPath } from "./bar-geometry";

/** A pulse with no control stops on its own after this long (WCAG 2.2.2 Pause, Stop, Hide). */
const AUTO_PLAY_LIMIT_MS = 5000;

/** True once `limitMs` has passed since `active` turned on; false again when it turns off or `restartKey` changes. */
function useAutoPlayLimit(
  active: boolean,
  restartKey: unknown,
  limitMs = AUTO_PLAY_LIMIT_MS,
): boolean {
  const [expired, setExpired] = React.useState(false);
  // Reset while rendering when the run changes, so a stale "expired" never reaches the screen.
  const [run, setRun] = React.useState({ active, restartKey });
  if (
    !(Object.is(run.active, active) && Object.is(run.restartKey, restartKey))
  ) {
    setRun({ active, restartKey });
    setExpired(false);
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: `restartKey` restarts the timer.
  React.useEffect(() => {
    if (!active) {
      return;
    }
    const id = window.setTimeout(() => setExpired(true), limitMs);
    return () => window.clearTimeout(id);
  }, [active, restartKey, limitMs]);
  return expired;
}

/** One stacked part of a depth bar, bottom to top. */
export interface BarDepthSegment {
  color: ChartColor;
  value: number;
}

export interface BarDepthConfig {
  /** Opacity 0–1 of the contact shadow at the baseline; 0 removes it. Defaults to 0.26. */
  groundShadow?: number;
  /** Smallest drawn height in pixels; pass the same value to `Bar minBarHeight`. Defaults to 0. */
  minBarHeight?: number;
  /** Stacked segments of each row, bottom to top; the side face splits to match and the lid takes the top colour. */
  segmentsAccessor?: (datum: ChartDatum) => BarDepthSegment[];
}

const BarDepthContext = React.createContext<
  Required<Omit<BarDepthConfig, "segmentsAccessor">> &
    Pick<BarDepthConfig, "segmentsAccessor">
>({
  groundShadow: 0.26,
  minBarHeight: 0,
});

export interface BarDepthProviderProps extends BarDepthConfig {
  children?: React.ReactNode;
}

/** Shared depth settings for every depth layer below it. Wrap it around the `BarChart`, not inside it. */
export function BarDepthProvider({
  segmentsAccessor,
  groundShadow = 0.26,
  minBarHeight = 0,
  children,
}: BarDepthProviderProps) {
  const value = React.useMemo(
    () => ({ groundShadow, minBarHeight, segmentsAccessor }),
    [segmentsAccessor, groundShadow, minBarHeight],
  );
  return (
    <BarDepthContext.Provider value={value}>
      {children}
    </BarDepthContext.Provider>
  );
}

/** Depth offset of a bar `thickness` wide: the lid recedes up and to the right. */
function depthOffset(thickness: number): { dx: number; dy: number } {
  const d = Math.max(2, Math.min(12, thickness * 0.3));
  return { dx: d, dy: d * 0.6 };
}

const sideShade = (role: ChartColor) =>
  `color-mix(in oklab, ${chartColorVar(role)} 72%, ${CHART_CHROME.foreground})`;
const lidShade = (role: ChartColor) =>
  `color-mix(in oklab, ${chartColorVar(role)} 70%, ${CHART_CHROME.surface})`;

/** Front-face rectangle of a depth bar after the depth provider's floor. */
function useDepthRects(dataKey: string): BarRect[] {
  const { minBarHeight } = React.useContext(BarDepthContext);
  return useBarRects(dataKey, { minBarHeight });
}

export interface BarDepthBackProps {
  /** Role of the side and top faces. Defaults to the series role. */
  color?: ChartColor;
  /** Role per bar; wins over `color`. */
  colorAccessor?: (datum: ChartDatum, index: number) => ChartColor;
  /** Key of the bar values; match the sibling `Bar`. */
  dataKey: string;
}

function BarDepthBackImpl({
  dataKey,
  color,
  colorAccessor,
}: BarDepthBackProps) {
  const chart = useChart();
  const { segmentsAccessor, groundShadow } = React.useContext(BarDepthContext);
  const rects = useDepthRects(dataKey);
  const opacityOf = useRowOpacity(0.3);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const id = useChartId("bar-depth");
  if (chart.orientation !== "vertical") {
    return null;
  }
  const role = color ?? chart.seriesFor(dataKey)?.color ?? "chart-1";
  const scale = chart.valueScale(chart.seriesFor(dataKey)?.yAxisId);

  return (
    <g data-slot="chart-bar-depth-back" data-series={dataKey}>
      <defs>
        <radialGradient id={`${id}-shadow`}>
          <stop
            offset="0"
            stopColor={CHART_CHROME.foreground}
            stopOpacity={1}
          />
          <stop
            offset="1"
            stopColor={CHART_CHROME.foreground}
            stopOpacity={0}
          />
        </radialGradient>
      </defs>
      {rects.map((rect) => {
        if (!rect.defined) {
          return null;
        }
        const { dx, dy } = depthOffset(rect.thickness);
        const { x, width: w } = rect;
        const base = rect.basePixel;
        const segments = segmentsAccessor?.(chart.data[rect.index]) ?? null;
        // With segments the bar spans their sum; otherwise its own front face.
        let top = rect.y;
        let faces: { from: number; to: number; role: ChartColor }[];
        if (segments?.length) {
          let running = 0;
          faces = segments.map((segment) => {
            const from = scale(running * rect.progress);
            running += segment.value;
            return {
              from,
              role: segment.color,
              to: scale(running * rect.progress),
            };
          });
          top = Math.min(...faces.map((f) => f.to), base);
        } else {
          const own =
            colorAccessor?.(chart.data[rect.index], rect.index) ?? role;
          faces = [{ from: base, role: own, to: top }];
        }
        const lidRole = faces.at(-1)?.role ?? role;
        return (
          <motion.g
            key={rect.index}
            data-mark="depth"
            initial={false}
            animate={{ opacity: opacityOf(rect.index) }}
            transition={hover}
          >
            {groundShadow > 0 && (
              <ellipse
                cx={x + (w + dx) / 2}
                cy={base}
                rx={(w + dx) / 2 + 2}
                ry={3}
                fill={`url(#${id}-shadow)`}
                opacity={groundShadow}
              />
            )}
            {faces.map((face, k) => {
              const a = Math.max(face.from, face.to);
              const b = Math.min(face.from, face.to);
              return (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
                  key={k}
                  d={`M${x + w},${a} L${x + w + dx},${a - dy} L${x + w + dx},${b - dy} L${x + w},${b} Z`}
                  fill={sideShade(face.role)}
                />
              );
            })}
            <path
              d={`M${x},${top} L${x + w},${top} L${x + w + dx},${top - dy} L${x + dx},${top - dy} Z`}
              fill={lidShade(lidRole)}
            />
          </motion.g>
        );
      })}
    </g>
  );
}

/** The side and top faces of a 3D bar. Place it before the `Bar` (which takes `perspective`). */
export const BarDepthBack = withChartRole(BarDepthBackImpl, {});

export interface BarDepthFrontProps {
  /** Key of the bar values; match the sibling `Bar`. */
  dataKey: string;
}

function BarDepthFrontImpl({ dataKey }: BarDepthFrontProps) {
  const chart = useChart();
  const rects = useDepthRects(dataKey);
  const opacityOf = useRowOpacity(0.3);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const id = useChartId("bar-glass");
  if (chart.orientation !== "vertical") {
    return null;
  }
  return (
    <g
      data-slot="chart-bar-depth-front"
      data-series={dataKey}
      pointerEvents="none"
    >
      <defs>
        <linearGradient id={`${id}-sheen`} x1="0" x2="1" y1="0" y2="0">
          <stop
            offset="0"
            stopColor={CHART_CHROME.surface}
            stopOpacity={0.35}
          />
          <stop
            offset="0.4"
            stopColor={CHART_CHROME.surface}
            stopOpacity={0.05}
          />
          <stop
            offset="0.85"
            stopColor={CHART_CHROME.surface}
            stopOpacity={0}
          />
          <stop
            offset="1"
            stopColor={CHART_CHROME.surface}
            stopOpacity={0.14}
          />
        </linearGradient>
      </defs>
      {rects.map((rect) =>
        rect.defined ? (
          <motion.path
            key={rect.index}
            d={barPath(
              rect.x,
              rect.y,
              rect.width,
              rect.height,
              0,
              rect.valueEnd,
            )}
            fill={`url(#${id}-sheen)`}
            initial={false}
            animate={{ opacity: opacityOf(rect.index) }}
            transition={hover}
          />
        ) : null,
      )}
    </g>
  );
}

/** The glass sheen over the front of a 3D bar. Place it after the `Bar`. */
export const BarDepthFront = withChartRole(BarDepthFrontImpl, {});

export interface BarPulseProps {
  /** Row of the bar to pulse. */
  activeIndex?: number;
  /** Key of the bar values. */
  dataKey: string;
  /** Freeze the sweep and keep the bar's depth treatment. Defaults to false. */
  pulsePaused?: boolean;
}

function BarPulseImpl({
  dataKey,
  activeIndex,
  pulsePaused = false,
}: BarPulseProps) {
  const chart = useChart();
  const rects = useDepthRects(dataKey);
  const id = useChartId("bar-pulse");
  const ref = React.useRef<SVGGElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion() === true || chart.motion.reduced;
  const rect = activeIndex === undefined ? undefined : rects[activeIndex];
  const wanted =
    !reduced && inView && !pulsePaused && !!rect?.defined && rect.progress >= 1;
  const expired = useAutoPlayLimit(wanted, activeIndex);
  const running = wanted && !expired;
  if (!rect?.defined || chart.orientation !== "vertical") {
    return <g ref={ref} />;
  }
  const band = Math.max(8, rect.height * 0.35);
  return (
    <g
      ref={ref}
      data-slot="chart-bar-pulse"
      data-running={running || undefined}
      pointerEvents="none"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path
            d={barPath(
              rect.x,
              rect.y,
              rect.width,
              rect.height,
              0,
              rect.valueEnd,
            )}
          />
        </clipPath>
        <linearGradient id={`${id}-band`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={CHART_CHROME.surface} stopOpacity={0} />
          <stop
            offset="0.5"
            stopColor={CHART_CHROME.surface}
            stopOpacity={0.45}
          />
          <stop offset="1" stopColor={CHART_CHROME.surface} stopOpacity={0} />
        </linearGradient>
      </defs>
      {running ? (
        <g clipPath={`url(#${id}-clip)`}>
          <motion.rect
            x={rect.x}
            width={rect.width}
            height={band}
            fill={`url(#${id}-band)`}
            initial={{ y: rect.y + rect.height }}
            animate={{ y: rect.y - band }}
            transition={{
              duration: chart.motion.reveal.duration * 2,
              ease: chart.motion.reveal.ease,
              repeat: Number.POSITIVE_INFINITY,
            }}
          />
        </g>
      ) : null}
    </g>
  );
}

/**
 * A sweep up one bar to mark a live value. It stops under reduced motion, off screen, when paused and after the
 * auto-play limit.
 */
export const BarPulse = withChartRole(BarPulseImpl, {});
