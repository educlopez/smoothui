"use client";

import {
  type ChartColor,
  ChartPattern,
  chartColorAlpha,
  chartColorVar,
  chartPatternFill,
  isChartColor,
  paletteColor,
  useChartId,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import * as React from "react";
import {
  type GanttConfig,
  type GanttKindConfig,
  type GanttPaint,
  useOptionalGantt,
} from "./gantt-context";

/** Kinds in order: the config keys (without `default`), then kinds found in the data. */
export function ganttKinds(
  config: GanttConfig,
  dataKinds: (string | undefined)[] = [],
): string[] {
  const kinds = Object.keys(config).filter((k) => k !== "default");
  for (const kind of dataKinds) {
    if (kind && !kinds.includes(kind)) {
      kinds.push(kind);
    }
  }
  return kinds;
}

function defsBase(prefix: string, kinds: string[], kind: string | undefined) {
  const index = kind ? kinds.indexOf(kind) : -1;
  const slot = index === -1 ? "default" : String(index);
  return { base: `${prefix}-kind-${slot}`, index };
}

/** The role a kind reads as in legends and swatches: its colour, gradient end, pattern colour or stroke. */
function kindColor(entry: GanttKindConfig, position: number): ChartColor {
  if (isChartColor(entry.color)) {
    return entry.color;
  }
  if (entry.gradient) {
    return entry.gradient[1];
  }
  if (entry.pattern) {
    return entry.patternColor ?? "comparison";
  }
  return entry.stroke ?? paletteColor(position);
}

/** How a kind is painted, from its config entry. Unset colours follow the kind's palette position. */
export function resolveGanttPaint(
  config: GanttConfig,
  kinds: string[],
  kind: string | undefined,
  idPrefix: string,
): GanttPaint {
  const entry = (kind ? config[kind] : undefined) ?? config.default ?? {};
  const { index, base } = defsBase(idPrefix, kinds, kind);
  const position = Math.max(0, index);
  const hasAnyPaint =
    entry.color || entry.gradient || entry.pattern || entry.stroke;
  const color = kindColor(entry, position);
  let fill = "none";
  let fillOpacity = entry.opacity ?? 1;
  if (entry.gradient) {
    fill = `url(#${base}-g)`;
  } else if (entry.color && entry.pattern) {
    fill = chartColorVar(entry.color);
    fillOpacity = entry.opacity ?? 0.18;
  } else if (entry.color) {
    fill = chartColorVar(entry.color);
  } else if (entry.pattern) {
    fill = chartColorAlpha(entry.patternColor ?? "comparison", 0.08);
  } else if (!hasAnyPaint) {
    fill = chartColorVar(undefined, position);
  }
  return {
    className: entry.className,
    color,
    fill,
    fillOpacity,
    kind: kind ?? "default",
    label: entry.label ?? kind ?? "",
    patternFill: entry.pattern ? chartPatternFill(`${base}-p`) : undefined,
    stroke: entry.stroke ? chartColorVar(entry.stroke) : undefined,
    strokeDasharray:
      entry.stroke && entry.strokeStyle === "dashed" ? "3 2" : undefined,
  };
}

/** The gradients and patterns of every kind. Rendered once, inside the chart's background SVG. */
export function GanttFillDefs({
  config,
  kinds,
  idPrefix,
}: {
  config: GanttConfig;
  kinds: string[];
  idPrefix: string;
}) {
  const entries: [string | undefined, string][] = [
    ...kinds.map((k): [string, string] => [
      k,
      defsBase(idPrefix, kinds, k).base,
    ]),
    [undefined, `${idPrefix}-kind-default`],
  ];
  return (
    <defs>
      {entries.map(([kind, base]) => {
        const entry = (kind ? config[kind] : config.default) ?? {};
        return (
          <React.Fragment key={base}>
            {entry.gradient ? (
              <linearGradient
                id={`${base}-g`}
                x1="0"
                x2="1"
                y1="0"
                y2="0"
                gradientTransform={
                  entry.gradientAngle
                    ? `rotate(${entry.gradientAngle} 0.5 0.5)`
                    : undefined
                }
              >
                <stop offset="0" stopColor={chartColorVar(entry.gradient[0])} />
                <stop offset="1" stopColor={chartColorVar(entry.gradient[1])} />
              </linearGradient>
            ) : null}
            {entry.pattern ? (
              <ChartPattern
                id={`${base}-p`}
                preset={entry.pattern}
                color={entry.patternColor ?? entry.color ?? "comparison"}
                scale={entry.patternScale ?? 1}
                strokeWidth={entry.patternStrokeWidth ?? 1.25}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </defs>
  );
}

/** Legend entries for `ChartLegend`, one per kind, with the kind on each. */
export function ganttLegendItems(
  config: GanttConfig,
): { kind: string; label: string; color: ChartColor }[] {
  const kinds = ganttKinds(config);
  return kinds.map((kind) => {
    const paint = resolveGanttPaint(config, kinds, kind, "legend");
    return { color: paint.color, kind, label: paint.label };
  });
}

export interface GanttSwatchProps extends Omit<
  React.ComponentProps<"svg">,
  "children"
> {
  /** Defaults to the chart's config when inside a `GanttChart`. */
  config?: GanttConfig;
  /** The kind to draw. */
  kind: string;
  /** Edge in pixels. Defaults to 12. */
  size?: number;
}

/** A kind's real fill (gradient, pattern, outline) as a small swatch, for legends and custom tooltips. */
export function GanttSwatch({
  kind,
  config: configProp,
  size = 12,
  className,
  ...props
}: GanttSwatchProps) {
  const chart = useOptionalGantt();
  const config = configProp ?? chart?.config ?? {};
  const id = useChartId("gantt-swatch");
  const kinds = ganttKinds(config);
  const paint = resolveGanttPaint(config, kinds, kind, id);
  const inset = paint.stroke ? 0.5 : 0;
  return (
    <svg
      {...props}
      aria-hidden="true"
      data-slot="gantt-swatch"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
    >
      <GanttFillDefs config={config} kinds={kinds} idPrefix={id} />
      <rect
        x={inset}
        y={inset}
        width={size - inset * 2}
        height={size - inset * 2}
        rx={size / 4}
        fill={paint.fill}
        fillOpacity={paint.fillOpacity}
      />
      {paint.patternFill ? (
        <rect
          x={inset}
          y={inset}
          width={size - inset * 2}
          height={size - inset * 2}
          rx={size / 4}
          fill={paint.patternFill}
        />
      ) : null}
      {paint.stroke ? (
        <rect
          x={inset}
          y={inset}
          width={size - inset * 2}
          height={size - inset * 2}
          rx={size / 4}
          fill="none"
          stroke={paint.stroke}
          strokeDasharray={paint.strokeDasharray}
        />
      ) : null}
    </svg>
  );
}

/** `GanttSwatch` under the name legends use. */
export const GanttLegendMarker = GanttSwatch;
