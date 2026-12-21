"use client";

import type {
  ChartTooltipPoint,
  ChartTooltipRow,
} from "@repo/smoothui/components/chart";
import {
  CartesianChart,
  type CartesianChartProps,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  useChart,
  useChartId,
  useTweenedNumbers,
  withChartRole,
} from "@repo/smoothui/components/chart";
import {
  hasContinuousX,
  insetXDomain,
  normalizeScatterFamilyChildren,
  type ScatterFamilyMessages,
  useScatterFamilyMessages,
} from "@repo/smoothui/components/scatter-chart";
import * as React from "react";

/**
 * Open, high, low and close per period as candles, coloured by rise or fall, with the shared axes, grid and tooltip.
 * Prices or any measure with an opening, a range and a close per period. Choose LineChart for a single closing value.
 */
export interface CandlestickChartProps extends Omit<
  CartesianChartProps,
  "messages"
> {
  /** Replaces any of the English strings: the shared chart ones plus the price names (`open`, `high`, `low`, `close`). */
  messages?: CartesianChartProps["messages"] & Partial<ScatterFamilyMessages>;
}

/**
 * A candlestick chart: open, high, low and close of each row, on a time or label axis. The value axis floats around
 * the wicks instead of starting at zero. Compose it with `Candlestick` and the chart utilities.
 */
export function CandlestickChart({
  children,
  data,
  xDataKey = "date",
  xDomain,
  ...props
}: CandlestickChartProps) {
  const messages = useScatterFamilyMessages(props.messages);
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  // Half a row of space at each end, so the first and last candles stay inside the plot.
  const insetDomain = React.useMemo(
    () =>
      !xDomain && hasContinuousX(rows, xDataKey)
        ? insetXDomain(rows, xDataKey, 0.5)
        : undefined,
    [xDomain, rows, xDataKey],
  );
  const normalized = React.useMemo(
    () =>
      normalizeScatterFamilyChildren(children, { candleName: messages.close }),
    [children, messages.close],
  );
  return (
    <CartesianChart
      {...props}
      data={rows}
      xDataKey={xDataKey}
      xDomain={xDomain ?? insetDomain}
      options={{
        bandOuterPadding: 0.5,
        name: "candlestick-chart",
        skeleton: "bars",
      }}
    >
      {normalized}
    </CartesianChart>
  );
}

export interface CandlestickProps {
  /** Draw with the chart's reveal and morph to new data. Defaults to true. */
  animate?: boolean;
  /** Paint of the body of falling candles instead of their role, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. The body keeps a hairline in the role, so direction still reads. */
  bodyFillNegative?: string;
  /** Paint of the body of rising candles instead of their role; see `bodyFillNegative`. */
  bodyFillPositive?: string;
  /** Pattern over the body of falling candles, in their role. */
  bodyPatternNegative?: ChartPatternPreset;
  /** Pattern over the body of rising candles, in their role. */
  bodyPatternPositive?: ChartPatternPreset;
  /** Space between candles as a share of the step, 0–1; wins over `widthRatio`. */
  candleGap?: number;
  /** Fixed body width in pixels; wins over `candleGap` and `widthRatio`. */
  candleWidth?: number;
  className?: string;
  closeKey?: string;
  /** Series key, used by the tooltip and announcements. Defaults to `closeKey`. */
  dataKey?: string;
  /** Opacity of the other candles while one is active. Defaults to 0.4. */
  fadedOpacity?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  highKey?: string;
  lowKey?: string;
  /** Name in the tooltip and announcements. Defaults to the close message. */
  name?: string;
  /** Role of candles that close below their open. Defaults to `negative`. */
  negativeFill?: ChartColor;
  openKey?: string;
  /** Role of candles that close at or above their open. Defaults to `positive`. */
  positiveFill?: ChartColor;
  /** Wick width in pixels. Defaults to 1. */
  wickWidth?: number;
  /** Body width as a share of the step between rows, 0–1. Defaults to 0.6. */
  widthRatio?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

/** Above this many candles they follow the data directly instead of morphing. */
const MORPH_LIMIT = 160;

function CandlestickImpl({
  openKey = "open",
  highKey = "high",
  lowKey = "low",
  closeKey = "close",
  yAxisId = "left",
  positiveFill = "positive",
  negativeFill = "negative",
  bodyPatternPositive,
  bodyPatternNegative,
  bodyFillPositive,
  bodyFillNegative,
  widthRatio = 0.6,
  candleGap,
  candleWidth,
  wickWidth = 1,
  fadedOpacity = 0.4,
  animate = true,
  className,
}: CandlestickProps) {
  const chart = useChart();
  const id = useChartId("candles");
  const n = chart.data.length;
  const target = React.useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < n; i += 1) {
      for (const key of [openKey, highKey, lowKey, closeKey]) {
        out.push(chart.valueOf(key, i) ?? Number.NaN);
      }
    }
    return out;
  }, [chart, n, openKey, highKey, lowKey, closeKey]);
  const intent =
    animate && n <= MORPH_LIMIT
      ? chart.motion.replace
      : { ...chart.motion.replace, duration: 0 };
  const values = useTweenedNumbers(target, intent);
  const scale = chart.valueScale(yAxisId);
  const ratio =
    candleGap === undefined
      ? Math.min(1, Math.max(0, widthRatio))
      : 1 - Math.min(1, Math.max(0, candleGap));
  // The step is the smallest gap between rows as drawn (the inset axis included), else the chart's band width.
  const step = React.useMemo(() => {
    const xs = [
      ...new Set(
        chart.data.map((_, i) => chart.categoryAt(i)).filter(Number.isFinite),
      ),
    ].sort((a, b) => a - b);
    let gap = Number.POSITIVE_INFINITY;
    for (let i = 1; i < xs.length; i += 1) {
      if (xs[i] - xs[i - 1] > 0) {
        gap = Math.min(gap, xs[i] - xs[i - 1]);
      }
    }
    return chart.xKind === "band" || !Number.isFinite(gap)
      ? chart.bandWidth
      : gap;
  }, [chart]);
  const width = Math.max(1, candleWidth ?? step * ratio);
  const active = chart.activeIndex;
  const { hover } = chart.motion;
  const transition = chart.motion.reduced
    ? undefined
    : `opacity ${hover.duration}s cubic-bezier(${hover.ease.join(",")})`;

  return (
    <g
      data-slot="chart-candlestick"
      data-series={closeKey}
      className={className}
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
    >
      {bodyPatternPositive || bodyPatternNegative ? (
        <defs>
          {bodyPatternPositive ? (
            <ChartPattern
              id={`${id}-up`}
              preset={bodyPatternPositive}
              color={positiveFill}
            />
          ) : null}
          {bodyPatternNegative ? (
            <ChartPattern
              id={`${id}-down`}
              preset={bodyPatternNegative}
              color={negativeFill}
            />
          ) : null}
        </defs>
      ) : null}
      {Array.from({ length: n }, (_, i) => {
        const [open, high, low, close] = [0, 1, 2, 3].map(
          (k) => values[i * 4 + k] ?? target[i * 4 + k],
        );
        if (![open, high, low, close].every(Number.isFinite)) {
          return null;
        }
        const up = close >= open;
        const role = up ? positiveFill : negativeFill;
        const paint = chartColorVar(role);
        const pattern = up ? bodyPatternPositive : bodyPatternNegative;
        const bodyFill = up ? bodyFillPositive : bodyFillNegative;
        const x = chart.categoryAt(i);
        const top = scale(Math.max(open, close));
        const bottom = scale(Math.min(open, close));
        const faded = active !== null && active !== i;
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: one candle per row, keyed by row position
            key={i}
            data-mark="candle"
            data-direction={up ? "up" : "down"}
            opacity={faded ? fadedOpacity : 1}
            style={{ transition }}
          >
            <line
              x1={x}
              x2={x}
              y1={scale(high)}
              y2={scale(low)}
              stroke={paint}
              strokeWidth={wickWidth}
            />
            <rect
              data-part="body"
              x={x - width / 2}
              y={top}
              width={width}
              height={Math.max(1, bottom - top)}
              fill={bodyFill ?? paint}
              stroke={bodyFill ? paint : undefined}
              strokeWidth={bodyFill ? 1 : undefined}
              rx={Math.min(2, width / 4)}
            />
            {pattern ? (
              <rect
                x={x - width / 2}
                y={top}
                width={width}
                height={Math.max(1, bottom - top)}
                fill={chartPatternFill(`${id}-${up ? "up" : "down"}`)}
                opacity={0.6}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/**
 * One OHLC series of a CandlestickChart (or ComposedChart). Rising candles take `positiveFill`, falling ones
 * `negativeFill`; each draws its wick from high to low.
 */
export const Candlestick = withChartRole(CandlestickImpl, {
  extentProps: ["openKey", "highKey", "lowKey", "closeKey"],
  series: "candlestick",
  stackable: false,
});

/**
 * Tooltip rows with the four prices of the active candle, for `ChartTooltip rows`. Pass the same keys as the
 * `Candlestick` when they are not the defaults.
 */
export function useCandlestickTooltipRows(
  keys: {
    openKey?: string;
    highKey?: string;
    lowKey?: string;
    closeKey?: string;
  } = {},
  /** The same `messages` the chart takes, for the row labels. */
  overrides?: Partial<ScatterFamilyMessages>,
): (point: ChartTooltipPoint) => ChartTooltipRow[] {
  const messages = useScatterFamilyMessages(overrides);
  const {
    openKey = "open",
    highKey = "high",
    lowKey = "low",
    closeKey = "close",
  } = keys;
  return React.useCallback(
    (point: ChartTooltipPoint) => {
      const read = (key: string) => {
        const v = point.datum[key];
        return typeof v === "number" ? v : null;
      };
      const open = read(openKey);
      const close = read(closeKey);
      const color: ChartColor =
        open !== null && close !== null && close < open
          ? "negative"
          : "positive";
      return [
        { color, key: openKey, label: messages.open, value: open },
        { color, key: highKey, label: messages.high, value: read(highKey) },
        { color, key: lowKey, label: messages.low, value: read(lowKey) },
        { color, key: closeKey, label: messages.close, value: close },
      ];
    },
    [messages, openKey, highKey, lowKey, closeKey],
  );
}

export default CandlestickChart;
