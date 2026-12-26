"use client";

import {
  CHART_CHROME,
  ChartCenterStat,
  type ChartColor,
  type ChartFormatProps,
  type ChartFormatters,
  ChartPattern,
  type ChartPatternPreset,
  ChartState,
  type ChartStatusProps,
  ChartSummary,
  chartColorVar,
  chartPatternFill,
  type FormatNumberOptions,
  formatNumber,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
  useRevealProgress,
} from "@repo/smoothui/components/chart";
import {
  arcBoundingBox,
  DEG,
  type PolarA11yProps,
  type PolarDitherOptions,
  PolarDitherPattern,
  resolvePolarDither,
  useRadialMessages,
  withPolarMessages,
} from "@repo/smoothui/components/polar-chart";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  MotionConfig,
  type Transition,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";
import {
  type GaugeCenterDiscOptions,
  GaugeDial,
  type GaugeDialModel,
  type GaugeDotsOptions,
  type GaugeGlowOptions,
  type GaugeNeedleOptions,
  type GaugeNeedleVariant,
  type GaugeProgressRingOptions,
  type GaugeRulerOptions,
  type GaugeSectorOptions,
  type GaugeZone,
  gaugeNotchFill,
  gaugeRadii,
  gaugeZoneAt,
} from "./gauge-dial";

export type {
  GaugeCenterDiscOptions,
  GaugeDotsOptions,
  GaugeGlowOptions,
  GaugeNeedleOptions,
  GaugeNeedleVariant,
  GaugeProgressRingOptions,
  GaugeRulerLabelOptions,
  GaugeRulerOptions,
  GaugeSectorOptions,
  GaugeZone,
} from "./gauge-dial";

/**
 * One value on a dial or a segmented arc, from a minimum to a maximum, with optional bands and a centre label.
 * Use it for a single measure against its range or target, such as a score or a utilisation.
 */
export interface GaugeProps
  extends
    Omit<React.ComponentProps<"div">, "children" | "prefix" | "role">,
    Pick<ChartFormatProps, "valueFormat" | "formatValue" | "locale">,
    ChartStatusProps,
    PolarA11yProps {
  /** Role of the active notches or fill. Defaults to `chart-1`. */
  activeFill?: ChartColor;
  /** Fill opacity of the active notches. Defaults to 1. */
  activeFillOpacity?: number;
  /** Two roles for the active ramp. Defaults to `chart-1` → `chart-5`. */
  activeGradient?: [ChartColor, ChartColor];
  /** Pattern drawn as the active fill, in `activeFill`. */
  activePattern?: ChartPatternPreset;
  /** Arc only: notch track, one rounded stroke, or no track. Defaults to `notches`. */
  arcStyle?: "notches" | "solid" | "none";
  /** Arc only: solid stroke thickness as a fraction of the size. Defaults to 0.035. */
  arcThickness?: number;
  /** Arc only: ringed disc behind the label. */
  centerDisc?: boolean | GaugeCenterDiscOptions;
  /** Arc only: shrinks, then compacts, then truncates the centre value so it never leaves the dial. Defaults to true. */
  centerFit?: boolean;
  /** The statistic written in the label; omit for a track-only gauge. Also the meter's spoken value. */
  centerValue?: number;
  /** `ChartPattern` definitions, for parts that point at a pattern id. */
  children?: React.ReactNode;
  /** Label under the value. Defaults to `messages.total` ("Total"). */
  defaultLabel?: string;
  /** Fill the lit notches or value arc with ordered-dither cells over a faint tint. The ramp comes from the dial:
   * `angular` (default) runs along the arc, sparse at the start and solid at the end; `radial` runs across the
   * track. On a linear gauge it runs left to right. Wins over `fill`. */
  dither?: boolean | PolarDitherOptions;
  /** Arc only: concentric dot rings that light up to the value. */
  dots?: boolean | GaugeDotsOptions;
  endAngle?: number;
  /** Scales the delay before the sweep starts (0.25–2.5). Defaults to 1. */
  enterStaggerScale?: number;
  /** Motion transition of the fill sweep. Defaults to a zero-bounce spring over the chart reveal duration. */
  enterTransition?: Transition;
  /** Paint of the lit notches or value arc, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset` among the
   * children; wins over `activeFill`, `activePattern`, the gradient and the zones. */
  fill?: string;
  /** `format-number` options for `centerValue`, in the chart locale. */
  formatOptions?: FormatNumberOptions;
  /** Soft bloom on the lit fill. Off by default. */
  glow?: boolean | GaugeGlowOptions;
  height?: number;
  /** Role of the track. Defaults to the border chrome. */
  inactiveFill?: ChartColor;
  /** Fill opacity of the track. Defaults to 0.8. */
  inactiveFillOpacity?: number;
  /** Two roles for the inactive ramp. Defaults to the active ramp. */
  inactiveGradient?: [ChartColor, ChartColor];
  /** Pattern drawn as the track, in `inactiveFill`. */
  inactivePattern?: ChartPatternPreset;
  /** Linear gauges: label alignment. Defaults to `start`. */
  labelAlign?: "start" | "center" | "end";
  /** Linear gauges: label position. Defaults to `top`. */
  labelPlacement?: "top" | "bottom" | "left" | "right";
  /** Linear only: track height in pixels. Defaults to 24. */
  linearHeight?: number;
  /** Arc only: pointer; `true` is `gradient`. */
  needle?: boolean | GaugeNeedleVariant | GaugeNeedleOptions;
  /** Corner fillet in pixels. Defaults to 0. */
  notchCornerRadius?: number;
  /** Notch depth as a percent of the default (5–100). Defaults to 100. */
  notchLengthPercent?: number;
  /** Linear only: notch width as a percent of its slot. Defaults to 80. */
  notchWidthPercent?: number;
  /** Arc (default) or a horizontal linear track. */
  orientation?: "arc" | "linear";
  /** Text before and after the value. */
  prefix?: string;
  /** Arc only: thin value ring around the track. */
  progressRing?: boolean | GaugeProgressRingOptions;
  /** Arc only: scale ticks and labels. */
  ruler?: boolean | GaugeRulerOptions;
  /** Arc only: wedge from the start to the value. */
  sector?: boolean | GaugeSectorOptions;
  /** Percent gap between notches. Defaults to 25. */
  spacing?: number;
  /** Arc sweep in degrees, 0 at 3 o'clock, clockwise. Defaults to 135 → 405. */
  startAngle?: number;
  suffix?: string;
  /** Notch count. Defaults to 40. */
  totalNotches?: number;
  /** Rectangular notches instead of tapered ones. Defaults to false (arc) and true (linear). */
  uniformWidth?: boolean;
  /** Per-notch colour ramp (solid arc: left → right gradient). Defaults to false. */
  useGradient?: boolean;
  /** Fill level, 0–100. */
  value: number;
  /** Fixed width or height in pixels; omit both to follow the container. */
  width?: number;
  /** Zones as a band around the track, as the fill colour, or both. Defaults to `band`. */
  zoneDisplay?: "band" | "fill" | "both";
  /** Coloured ranges on the 0–100 scale; later zones win. */
  zones?: GaugeZone[];
}

/** The centre statistic: with its own `format-number` options, else the chart's value format. */
function formatCenter(
  value: number,
  options: FormatNumberOptions | undefined,
  format: ChartFormatters,
): string {
  return options
    ? formatNumber(value, options, format.locale)
    : format.value(value);
}

const clamp100 = (v: number) =>
  Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0));

function asOptions<T extends object>(
  value: boolean | T | undefined,
): T | undefined {
  if (!value) {
    return;
  }
  return value === true ? ({} as T) : value;
}

/**
 * One value against a 0–100 range, as a dial or a linear track: notches, a solid arc or no track, with an optional
 * ruler, needle, zones, sector, progress ring, dots and centre disc. It is a meter: assistive technology reads its
 * value, minimum, maximum and formatted text; it takes no focus.
 */
function GaugeRoot({
  orientation = "arc",
  value,
  centerValue,
  labelPlacement = "top",
  labelAlign = "start",
  totalNotches = 40,
  spacing = 25,
  notchLengthPercent = 100,
  notchWidthPercent = 80,
  notchCornerRadius = 0,
  uniformWidth,
  startAngle = 135,
  endAngle = 405,
  linearHeight = 24,
  useGradient = false,
  activeGradient = ["chart-1", "chart-5"],
  inactiveGradient,
  activeFill,
  inactiveFill,
  activePattern,
  inactivePattern,
  fill: fillProp,
  dither,
  activeFillOpacity = 1,
  inactiveFillOpacity = 0.8,
  arcStyle = "notches",
  arcThickness = 0.035,
  ruler,
  needle,
  zones,
  zoneDisplay = "band",
  sector,
  progressRing,
  dots,
  glow,
  centerDisc,
  centerFit = true,
  enterTransition,
  enterStaggerScale = 1,
  defaultLabel,
  formatOptions,
  prefix,
  suffix,
  width: widthProp,
  height: heightProp,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  locale,
  messages: _messages,
  valueFormat,
  formatValue,
  className,
  style,
  children,
  ...props
}: GaugeProps) {
  const messages = useRadialMessages();
  const id = useChartId("gauge");
  const summaryId = `${id}-summary`;
  const motion = useChartMotion();
  const format = useChartFormat({ formatValue, locale, valueFormat });
  const target = clamp100(value);

  // The sweep: from 0 on mount, then from wherever it is.
  const reducedMotion = useReducedMotion() === true;
  const instant =
    motion.reduced || reducedMotion || motion.reveal.duration <= 0;
  const [shown, setShown] = React.useState(instant ? target : 0);
  const sweep = useMotionValue(instant ? target : 0);
  const mounted = React.useRef(false);
  if (instant && shown !== target) {
    setShown(target);
  }
  React.useEffect(() => {
    if (instant) {
      sweep.set(target);
      mounted.current = true;
      return;
    }
    const delay = mounted.current
      ? 0
      : 0.12 * Math.min(2.5, Math.max(0.25, enterStaggerScale));
    mounted.current = true;
    const controls = animate(sweep, target, {
      bounce: 0,
      delay,
      type: "spring",
      visualDuration: motion.reveal.duration || 0.9,
      ...enterTransition,
      onUpdate: (v: number) => setShown(v),
    });
    return () => controls.stop();
  }, [
    target,
    instant,
    sweep,
    motion.reveal.duration,
    enterStaggerScale,
    enterTransition,
  ]);
  const trackIn = useRevealProgress(motion.reveal, status === "ready");

  // The spoken and written value.
  const spoken = centerValue ?? target;
  const writtenNumber =
    centerValue === undefined
      ? formatNumber(
          target,
          { maximumFractionDigits: 0, style: "percent", ...formatOptions },
          format.locale,
        )
      : formatCenter(centerValue, formatOptions, format);
  const written = `${prefix ?? ""}${writtenNumber}${suffix ?? ""}`;
  const writtenCompact =
    centerValue === undefined
      ? undefined
      : `${prefix ?? ""}${
          formatOptions
            ? formatNumber(
                centerValue,
                { ...formatOptions, compact: true },
                format.locale,
              )
            : format.tick(centerValue)
        }${suffix ?? ""}`;
  const label = props["aria-label"] ?? messages.gauge;

  const containerRef = React.useRef<HTMLDivElement>(null);
  const polarStart = startAngle + 90;
  const polarEnd = endAngle + 90;
  const box = arcBoundingBox(polarStart, polarEnd);
  const boxWidth = Math.max(0.1, box.maxX - box.minX);
  const boxHeight = Math.max(0.1, box.maxY - box.minY);
  const isArc = orientation === "arc";
  const ratio = isArc ? boxWidth / boxHeight : undefined;
  const { width, height } = useChartDimensions(containerRef, {
    aspectRatio: ratio,
    height: isArc ? heightProp : linearHeight,
  });
  const pad = 2;
  const radius = Math.max(
    0,
    Math.min((width - pad * 2) / boxWidth, (height - pad * 2) / boxHeight),
  );
  const cx = (width - boxWidth * radius) / 2 - box.minX * radius;
  const cy = (height - boxHeight * radius) / 2 - box.minY * radius;

  const ditherOptions = resolvePolarDither(dither, {
    from: 0.25,
    kind: "angular",
    to: 1,
  });
  const ditherId = `${id}-dither`;
  const fill = ditherOptions ? `url(#${ditherId})` : fillProp;
  const needleOptions: GaugeNeedleOptions | undefined =
    typeof needle === "string"
      ? { variant: needle }
      : asOptions<GaugeNeedleOptions>(needle);
  const model: GaugeDialModel = {
    activeFill,
    activeFillOpacity,
    activeGradient,
    activePattern,
    arcStyle,
    arcThickness,
    centerDisc: asOptions<GaugeCenterDiscOptions>(centerDisc),
    dots: asOptions<GaugeDotsOptions>(dots),
    end: polarEnd,
    fill,
    format,
    glow: asOptions<GaugeGlowOptions>(glow),
    id,
    inactiveFill,
    inactiveFillOpacity,
    inactiveGradient,
    inactivePattern,
    needle: needleOptions,
    notchCornerRadius,
    notchLengthPercent,
    progressRing: asOptions<GaugeProgressRingOptions>(progressRing),
    radius,
    ruler: asOptions<GaugeRulerOptions>(ruler),
    sector: asOptions<GaugeSectorOptions>(sector),
    shown,
    spacing,
    start: polarStart,
    totalNotches,
    trackIn,
    uniformWidth: uniformWidth ?? false,
    useGradient,
    zoneDisplay,
    zones,
  };

  const radii = gaugeRadii(model);
  const ditherDef = ditherOptions ? (
    <PolarDitherPattern
      arc={{
        endAngle: polarEnd * DEG,
        innerRadius: model.arcStyle === "none" ? 0 : radii.trackInner,
        outerRadius: radii.trackOuter,
        startAngle: polarStart * DEG,
      }}
      color={activeFill ?? "chart-1"}
      id={ditherId}
      options={ditherOptions}
      rect={
        isArc
          ? undefined
          : { height: linearHeight, width, x: 0, y: height - linearHeight }
      }
    />
  ) : null;
  const patternDefs = (
    <>
      {ditherDef}
      {activePattern ? (
        <ChartPattern
          id={`${id}-active-pattern`}
          preset={activePattern}
          color={activeFill ?? "chart-1"}
        />
      ) : null}
      {inactivePattern ? (
        <ChartPattern
          id={`${id}-inactive-pattern`}
          preset={inactivePattern}
          color={inactiveFill ?? "comparison"}
        />
      ) : null}
      {model.sector?.pattern ? (
        <ChartPattern
          id={`${id}-sector-pattern`}
          preset={model.sector.pattern}
          color={model.sector.color ?? "chart-1"}
        />
      ) : null}
      {children}
    </>
  );

  const labelBlock =
    centerValue === undefined ? null : (
      <div
        data-slot="gauge-label"
        className={cn(
          "flex flex-col gap-0.5",
          isArc && "items-center text-center",
          !isArc && labelAlign === "center" && "items-center text-center",
          !isArc && labelAlign === "end" && "items-end text-end",
        )}
        aria-hidden="true"
      >
        <span
          data-slot="gauge-value"
          className="font-semibold text-2xl text-foreground tabular-nums"
        >
          {written}
        </span>
        <span className="text-muted-foreground text-xs">
          {defaultLabel ?? messages.total}
        </span>
      </div>
    );

  let plot: React.ReactNode;
  if (status !== "ready") {
    plot = (
      <ChartState
        status={status}
        onRetry={onRetry}
        shape={isArc ? "disc" : "line"}
        aria-label={status === "loading" ? loadingLabel : undefined}
      />
    );
  } else if (isArc) {
    plot = (
      <>
        <svg
          width={width}
          height={height}
          className="block overflow-visible"
          aria-hidden="true"
        >
          <defs>{patternDefs}</defs>
          <rect
            data-slot="chart-plane"
            width={width}
            height={height}
            fill="none"
            pointerEvents="none"
          />
          <g transform={`translate(${cx},${cy})`}>
            <GaugeDial model={model} />
          </g>
        </svg>
        {centerValue === undefined ? null : (
          <div
            data-slot="gauge-label"
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{ left: cx, top: cy }}
            aria-hidden="true"
          >
            <ChartCenterStat
              radius={
                model.centerDisc
                  ? (model.centerDisc.radius ?? 0.19) * radius * 2
                  : radii.innerLimit
              }
              fit={centerFit}
              value={written}
              compactValue={writtenCompact}
              label={defaultLabel ?? messages.total}
            />
          </div>
        )}
      </>
    );
  } else {
    const n = Math.max(1, Math.round(totalNotches));
    const slot = width / n;
    const notchWidth = Math.max(
      1,
      slot * (Math.min(100, Math.max(5, notchWidthPercent)) / 100),
    );
    const notchHeight =
      linearHeight * (Math.min(100, Math.max(5, notchLengthPercent)) / 100);
    const lit = Math.round((shown / 100) * n);
    const uniform = uniformWidth ?? true;
    const zoneFill = zones?.length && zoneDisplay !== "band";
    const activePaint = activePattern
      ? chartPatternFill(`${id}-active-pattern`)
      : chartColorVar(activeFill ?? "chart-1");
    let inactivePaint: string = inactiveFill
      ? chartColorVar(inactiveFill)
      : CHART_CHROME.grid;
    if (inactivePattern) {
      inactivePaint = chartPatternFill(`${id}-inactive-pattern`);
    }
    plot = (
      <svg
        width={width}
        height={height}
        className="block overflow-visible"
        aria-hidden="true"
      >
        <defs>{patternDefs}</defs>
        <g data-slot="gauge-track">
          {Array.from({ length: n }, (_, i) => {
            const isLit = i < lit;
            const t = n > 1 ? i / (n - 1) : 0;
            const zone = zoneFill
              ? gaugeZoneAt(zones, ((i + 0.5) / n) * 100)
              : undefined;
            const notchFill = gaugeNotchFill({
              activeGradient,
              activePaint,
              inactiveFill,
              inactiveGradient,
              inactivePaint,
              isLit,
              t,
              useGradient,
              zoneColor: zone?.color,
            });
            const x = i * slot + (slot - notchWidth) / 2;
            const y = height - notchHeight;
            const opacity = isLit
              ? activeFillOpacity
              : inactiveFillOpacity * trackIn;
            return (
              <g
                // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
                key={i}
                data-mark="notch"
                data-lit={isLit ? "true" : "false"}
                fill={isLit && fill ? fill : notchFill}
                fillOpacity={opacity}
              >
                {uniform ? (
                  <rect
                    x={x}
                    y={y}
                    width={notchWidth}
                    height={notchHeight}
                    rx={Math.min(
                      notchCornerRadius,
                      notchWidth / 2,
                      notchHeight / 2,
                    )}
                  />
                ) : (
                  <polygon
                    points={`${x},${height} ${x + notchWidth},${height} ${x + notchWidth * 0.7},${y} ${x + notchWidth * 0.3},${y}`}
                  />
                )}
              </g>
            );
          })}
          {zones?.length && zoneDisplay !== "fill"
            ? zones.map((z, i) => (
                <rect
                  // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
                  key={`z${i}`}
                  data-mark="zone"
                  x={(clamp100(Math.min(z.from, z.to)) / 100) * width}
                  y={height + 3}
                  width={
                    ((clamp100(Math.max(z.from, z.to)) -
                      clamp100(Math.min(z.from, z.to))) /
                      100) *
                    width
                  }
                  height={2}
                  fill={chartColorVar(z.color)}
                />
              ))
            : null}
        </g>
      </svg>
    );
  }

  const horizontalLabel =
    !isArc && (labelPlacement === "left" || labelPlacement === "right");

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        {...props}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={target}
        aria-valuetext={written}
        aria-describedby={summary ? summaryId : undefined}
        data-slot="chart"
        data-chart="gauge"
        data-status={status}
        data-value={spoken}
        className={cn(
          "relative flex w-full gap-2",
          horizontalLabel ? "flex-row items-center" : "flex-col",
          className,
        )}
        style={{ width: widthProp, ...style }}
      >
        <ChartSummary id={summaryId}>{summary}</ChartSummary>
        {!isArc &&
          status === "ready" &&
          (labelPlacement === "top" || labelPlacement === "left") &&
          labelBlock}
        <div
          ref={containerRef}
          className={cn("relative min-h-0 w-full", horizontalLabel && "flex-1")}
          style={{
            aspectRatio:
              isArc && heightProp === undefined
                ? `${boxWidth} / ${boxHeight}`
                : undefined,
            height: isArc ? heightProp : linearHeight,
          }}
        >
          {plot}
        </div>
        {!isArc &&
          status === "ready" &&
          (labelPlacement === "bottom" || labelPlacement === "right") &&
          labelBlock}
      </div>
    </MotionConfig>
  );
}

/** Gauge with its `messages` prop available to every part. */
export const Gauge = withPolarMessages(GaugeRoot);

export default Gauge;
