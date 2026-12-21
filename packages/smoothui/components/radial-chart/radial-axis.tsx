"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import {
  domainTicks,
  polarToCartesian,
  radialStrokePath,
} from "@repo/smoothui/components/polar-chart";
import { scaleUtc } from "d3-scale";
import { radialTimeOf, useRadialChart, withRadialPart } from "./radial-context";

export interface RadialAxisProps {
  /** Spokes across the value band at every angle tick. Defaults to true on time and angular charts. */
  angleGrid?: boolean;
  /** Faint radial gradient inside the centre circle. Defaults to false. */
  centerGradient?: boolean;
  className?: string;
  /** Grid ring and spoke opacity. Defaults to 0.12. */
  gridOpacity?: number;
  /** Role of the labels. Defaults to the muted label chrome. */
  labelColor?: ChartColor;
  /** Band charts: label every n-th category. Defaults to 1. */
  labelEvery?: number;
  /** Band charts: format the category. */
  labelFormat?: (value: unknown, index: number) => string;
  /** Label rotation. Defaults to `radial` on band charts, else `horizontal`. */
  labelOrientation?: "horizontal" | "radial" | "tangential";
  /** Label radius as a fraction of the chart radius. Defaults to `layout.axisLabel`. */
  labelRadius?: number;
  /** Labels spaced evenly from the start angle, or `false` to hide them. Defaults depend on `angleType`. */
  labels?: string[] | false;
  /** Every n-th tick is long. Defaults to 6. */
  majorTickEvery?: number;
  /** Centre circle with a thin stroke. Defaults to true. */
  showCircle?: boolean;
  /** Angular charts: the category label at the start of each ring. Defaults to true. */
  showRingLabels?: boolean;
  /** Show the value tick labels. Defaults to true. */
  showValueLabels?: boolean;
  /** Role of the circle, ticks and grid. Defaults to `foreground`. */
  stroke?: ChartColor;
  /** Ticks just outside the centre circle. Defaults to 24 on clock charts, else 0. */
  tickCount?: number;
  /** Time charts: label at the tick or between ticks. Defaults to `between`. */
  timeLabelPosition?: "tick" | "between";
  /** Time charts: tick label format. Defaults to the short month in the chart locale (UTC). */
  timeTickFormat?: (date: Date) => string;
  /** Time charts: tick count hint or explicit tick times. Defaults to 12. */
  timeTicks?: number | (Date | number)[];
  /** Radial charts: angle in degrees of the value labels. Defaults to the start angle. */
  valueLabelAngle?: number;
  /** Value tick label format. Defaults to the compact chart format. */
  valueTickFormat?: (value: number) => string;
  /** Value grid: tick count hint or explicit values. Defaults to none (radial) or 5 (angular). */
  valueTicks?: number | number[];
}

type Orientation = NonNullable<RadialAxisProps["labelOrientation"]>;

function labelTransform(
  angle: number,
  x: number,
  y: number,
  orientation: Orientation,
): string | undefined {
  if (orientation === "horizontal") {
    return;
  }
  const a = ((angle % 360) + 360) % 360;
  if (orientation === "radial") {
    const flip = a > 180;
    return `rotate(${flip ? a + 90 : a - 90} ${x} ${y})`;
  }
  const flip = a > 90 && a < 270;
  return `rotate(${flip ? a + 180 : a} ${x} ${y})`;
}

function anchorFor(
  angle: number,
  orientation: Orientation,
): "start" | "middle" | "end" {
  if (orientation !== "radial") {
    return "middle";
  }
  const a = ((angle % 360) + 360) % 360;
  return a > 180 ? "end" : "start";
}

/** Where item `k` of `count` sits along the arc, 0 to 1: evenly around a full circle, end to end on a partial arc. */
function spreadFraction(k: number, count: number, fullCircle: boolean): number {
  if (fullCircle) {
    return k / count;
  }
  return count > 1 ? k / (count - 1) : 0;
}

function RadialAxisImpl({
  showCircle = true,
  centerGradient = false,
  tickCount,
  majorTickEvery = 6,
  labels,
  labelColor,
  stroke = "foreground",
  labelOrientation,
  labelRadius,
  labelEvery = 1,
  labelFormat,
  timeTicks = 12,
  timeTickFormat,
  timeLabelPosition = "between",
  angleGrid,
  valueTicks,
  valueTickFormat,
  showValueLabels = true,
  valueLabelAngle,
  showRingLabels = true,
  gridOpacity = 0.12,
  className,
}: RadialAxisProps) {
  const chart = useRadialChart();
  const {
    angleType,
    orientation,
    radius,
    layout,
    startAngle,
    endAngle,
    fullCircle,
    innerRadius,
    outerRadius,
    centerRadius,
    data,
    xDataKey,
    format,
    revealProgress,
  } = chart;
  const strokePaint = chartColorVar(stroke);
  const labelPaint = labelColor
    ? chartColorVar(labelColor)
    : CHART_CHROME.label;
  const textOrientation: Orientation =
    labelOrientation ?? (angleType === "band" ? "radial" : "horizontal");
  const labelR = (labelRadius ?? layout.axisLabel) * radius;
  const ticks =
    tickCount ?? (angleType === "clock" && orientation === "radial" ? 24 : 0);
  const gridOn =
    angleGrid ?? (angleType === "time" || orientation === "angular");
  const gradientId = `${chart.chartId}-axis-center`;
  const tickLabel = valueTickFormat ?? format.tick;
  const grow = revealProgress;

  // Angle labels.
  const angleLabels: { angle: number; text: string }[] = [];
  const spokes: number[] = [];
  if (orientation === "radial" && labels !== false) {
    if (Array.isArray(labels)) {
      const count = labels.length;
      for (const [k, text] of labels.entries()) {
        angleLabels.push({
          angle: chart.fractionToAngle(spreadFraction(k, count, fullCircle)),
          text,
        });
      }
    } else if (angleType === "clock") {
      const clock = fullCircle
        ? ["00", "06", "12", "18"]
        : ["00", "06", "12", "18", "24"];
      for (const [k, text] of clock.entries()) {
        angleLabels.push({ angle: chart.fractionToAngle(k / 4), text });
      }
    } else if (angleType === "band") {
      data.forEach((row, i) => {
        if (i % Math.max(1, labelEvery) !== 0) {
          return;
        }
        const raw = row[xDataKey];
        angleLabels.push({
          angle: chart.binAngle(i),
          text: labelFormat ? labelFormat(raw, i) : String(raw ?? ""),
        });
      });
    } else if (angleType === "time" && data.length) {
      const times = data
        .map((row) => radialTimeOf(row[xDataKey]))
        .filter((t): t is number => t !== null);
      if (times.length) {
        const lo = Math.min(...times);
        const hi = Math.max(...times);
        const tickTimes = Array.isArray(timeTicks)
          ? timeTicks.map((t) => (t instanceof Date ? t.getTime() : t))
          : scaleUtc()
              .domain([new Date(lo), new Date(hi)])
              .ticks(timeTicks)
              .map((d) => d.getTime());
        const fmt =
          timeTickFormat ??
          ((d: Date) =>
            new Intl.DateTimeFormat(format.locale, {
              month: "short",
              timeZone: "UTC",
            }).format(d));
        tickTimes.forEach((t, k) => {
          const angle = chart.timeToAngle(t);
          spokes.push(angle);
          if (timeLabelPosition === "tick") {
            angleLabels.push({ angle, text: fmt(new Date(t)) });
          } else {
            const next = tickTimes[k + 1];
            let nextAngle = endAngle;
            if (next !== undefined) {
              nextAngle = chart.timeToAngle(next);
            } else if (fullCircle) {
              nextAngle = chart.timeToAngle(tickTimes[0]) + 360;
            }
            angleLabels.push({
              angle: (angle + nextAngle) / 2,
              text: fmt(new Date(t)),
            });
          }
        });
      }
    }
  }

  // Value grid.
  const valueDomain =
    chart.valueDomain ??
    (valueTicks === undefined ? null : [chart.minValue, chart.valueMax()]);
  const tickValues: number[] = (() => {
    const hint = valueTicks ?? (orientation === "angular" ? 5 : undefined);
    if (hint === undefined || !valueDomain) {
      return [];
    }
    if (Array.isArray(hint)) {
      return hint;
    }
    return domainTicks(valueDomain[0], valueDomain[1], hint);
  })();
  const valueLabelA = valueLabelAngle ?? startAngle;

  return (
    <g data-slot="radial-axis" className={className}>
      {centerGradient ? (
        <defs>
          <radialGradient id={gradientId}>
            <stop offset="0" stopColor={strokePaint} stopOpacity={0} />
            <stop offset="1" stopColor={strokePaint} stopOpacity={0.08} />
          </radialGradient>
        </defs>
      ) : null}
      {showCircle ? (
        <circle
          data-slot="radial-axis-circle"
          r={centerRadius}
          fill={centerGradient ? `url(#${gradientId})` : "none"}
          stroke={strokePaint}
          strokeOpacity={0.2}
          strokeWidth={1}
        />
      ) : null}
      {ticks > 0 &&
        Array.from({ length: ticks }, (_, i) => {
          const angle = chart.fractionToAngle(
            spreadFraction(i, ticks, fullCircle),
          );
          const major = i % Math.max(1, majorTickEvery) === 0;
          const a = polarToCartesian(angle, layout.tickInner * radius);
          const b = polarToCartesian(
            angle,
            (major ? layout.tickMajorOuter : layout.tickMinorOuter) * radius,
          );
          return (
            <line
              key={`t${angle}`}
              data-mark="axis-tick"
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={strokePaint}
              strokeOpacity={major ? 0.45 : 0.25}
              strokeWidth={1}
              strokeLinecap="round"
            />
          );
        })}
      {gridOn &&
        orientation === "radial" &&
        spokes.map((angle) => {
          const a = polarToCartesian(angle, innerRadius);
          const b = polarToCartesian(angle, outerRadius);
          return (
            <line
              key={`s${angle}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={strokePaint}
              strokeOpacity={gridOpacity * grow}
              strokeWidth={1}
            />
          );
        })}
      {orientation === "radial" &&
        tickValues.map((v) => {
          const r = chart.valueScale(v, valueDomain?.[1]);
          const p = polarToCartesian(valueLabelA, r);
          return (
            <g key={`v${v}`} data-mark="value-ring">
              {fullCircle ? (
                <circle
                  r={r * (0.9 + 0.1 * grow)}
                  fill="none"
                  stroke={strokePaint}
                  strokeOpacity={gridOpacity * grow}
                  strokeDasharray="4 4"
                />
              ) : (
                <path
                  d={radialStrokePath(r, startAngle, endAngle)}
                  fill="none"
                  stroke={strokePaint}
                  strokeOpacity={gridOpacity * grow}
                  strokeDasharray="4 4"
                />
              )}
              {showValueLabels ? (
                <text
                  x={p.x + 3}
                  y={p.y}
                  dy="-0.3em"
                  fill={labelPaint}
                  fillOpacity={grow}
                  className="text-xs tabular-nums"
                  textAnchor="start"
                >
                  {tickLabel(v)}
                </text>
              ) : null}
            </g>
          );
        })}
      {orientation === "angular" && (
        <>
          {tickValues.map((v) => {
            const angle = chart.valueToAngle(v, valueDomain?.[1]);
            const a = polarToCartesian(angle, innerRadius);
            const b = polarToCartesian(angle, outerRadius);
            const l = polarToCartesian(angle, outerRadius + radius * 0.06);
            return (
              <g key={`av${v}`} data-mark="value-tick">
                {gridOn ? (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={strokePaint}
                    strokeOpacity={gridOpacity * grow}
                    strokeWidth={1}
                  />
                ) : null}
                {showValueLabels ? (
                  <text
                    x={l.x}
                    y={l.y}
                    fill={labelPaint}
                    fillOpacity={grow}
                    className="text-xs tabular-nums"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {tickLabel(v)}
                  </text>
                ) : null}
              </g>
            );
          })}
          {showRingLabels
            ? data.map((row, i) => {
                const [inner, outer] = chart.ringBand(i);
                const p = polarToCartesian(startAngle, (inner + outer) / 2);
                const raw = row[xDataKey];
                return (
                  <text
                    key={`rl${inner}`}
                    data-mark="axis-label"
                    x={p.x - 6}
                    y={p.y}
                    fill={labelPaint}
                    className="text-xs"
                    textAnchor="end"
                    dominantBaseline="middle"
                  >
                    {labelFormat ? labelFormat(raw, i) : String(raw ?? "")}
                  </text>
                );
              })
            : null}
        </>
      )}
      {angleLabels.map(({ angle, text }) => {
        const p = polarToCartesian(angle, labelR);
        return (
          <text
            key={`l${angle}-${text}`}
            data-mark="axis-label"
            x={p.x}
            y={p.y}
            fill={labelPaint}
            className="text-xs tabular-nums"
            textAnchor={anchorFor(angle, textOrientation)}
            dominantBaseline="middle"
            transform={labelTransform(angle, p.x, p.y, textOrientation)}
          >
            {text}
          </text>
        );
      })}
    </g>
  );
}

/** Axis chrome of a RadialChart: centre circle, tick ring, angle labels and optional value rings. */
export const RadialAxis = withRadialPart(RadialAxisImpl, "svg");
