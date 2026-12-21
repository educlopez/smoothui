"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  estimateLabelWidth,
} from "@repo/smoothui/components/chart";
import {
  type GanttContextValue,
  ganttPart,
  useGantt,
  useGanttLayer,
} from "./gantt-context";
import {
  type GanttTier,
  ganttTierOpacity,
  ganttTierTicks,
} from "./gantt-scale";

export interface GanttAxisProps {
  /** `highlight`: role of the hovered day's label. Defaults to `foreground`. */
  activeLabelColor?: ChartColor;
  /** Custom tick text. */
  formatLabel?: (date: Date, tier: GanttTier) => string;
  /** `highlight`: blend distance in pixels. Defaults to 80. */
  highlightRadius?: number;
  /** `fade` hides labels under the tooltip's date pill, `highlight` lights the hovered day's label, `auto` picks fade
   * when the tooltip shows a date pill and highlight otherwise (bottom axis). Defaults to `auto`. */
  hoverEffect?: "auto" | "fade" | "highlight" | "none";
  /** `highlight`: role of the labels near it. Defaults to `foreground`. */
  nearbyLabelColor?: ChartColor;
  /** `top` hosts the month row and the Today chip. Defaults to `bottom`. */
  position?: "top" | "bottom";
  /** `fade`: half the pill width in pixels. Defaults to 50. */
  tickerHalfWidth?: number;
  /** Tick tiers, coarsest first; each fades in by how many pixels its unit gets. Defaults to `["month"]` on top and
   * `["week", "day"]` at the bottom. */
  tiers?: GanttTier[];
}

const TIER_ROW = 16;
const AXIS_PAD = 6;
const LABEL_INSET = 4;
const LABEL_GAP = 6;

interface PlacedTick {
  day: number;
  end: number;
  /** The tick sits left of the plot and its label is pinned to the edge. */
  pinned: boolean;
  /** Wins a collision: today's tick or the hovered day. */
  priority: boolean;
  start: number;
}

/**
 * Days whose labels stay visible in one tier: labels are written from their tick to the right, so a label that would
 * run into the next one is dropped. A label pinned to the left edge always gives way to the real tick it covers, and
 * today's or the hovered day's label wins over a neighbour.
 */
function visibleTickDays(placed: PlacedTick[]): Set<number> {
  const kept: PlacedTick[] = [];
  for (const tick of placed) {
    const prev = kept.at(-1);
    if (!prev || prev.end + LABEL_GAP <= tick.start) {
      kept.push(tick);
    } else if (prev.pinned || (tick.priority && !prev.priority)) {
      kept[kept.length - 1] = tick;
    }
  }
  return new Set(kept.map((tick) => tick.day));
}

function defaultTiers(position: "top" | "bottom"): GanttTier[] {
  return position === "top" ? ["month"] : ["week", "day"];
}

/** The text of a tick in the chart locale. */
export function ganttTickLabel(
  chart: GanttContextValue,
  date: Date,
  tier: GanttTier,
  first: boolean,
): string {
  if (tier === "quarter") {
    return chart.messages.ganttQuarter(
      Math.floor(date.getMonth() / 3) + 1,
      date.getFullYear(),
    );
  }
  if (tier === "month") {
    return chart.formatDate(
      date,
      first || date.getMonth() === 0
        ? { month: "short", year: "numeric" }
        : { month: "short" },
    );
  }
  if (tier === "week") {
    return chart.formatDate(date, { day: "numeric", month: "short" });
  }
  return chart.formatDate(date, { day: "numeric" });
}

function GanttAxisImpl({
  position = "bottom",
  tiers,
  formatLabel,
  hoverEffect = "auto",
  tickerHalfWidth = 50,
  activeLabelColor = "foreground",
  nearbyLabelColor = "foreground",
  highlightRadius = 80,
}: GanttAxisProps) {
  const layer = useGanttLayer();
  const chart = useGantt();
  if (layer !== (position === "top" ? "axis-top" : "axis-bottom")) {
    return null;
  }
  const list = tiers ?? defaultTiers(position);
  const {
    horizon,
    x,
    plotWidth,
    today,
    weekStartsOn,
    targetDayWidth,
    hover,
    hasDatePill,
  } = chart;
  const height = AXIS_PAD * 2 + TIER_ROW * list.length;
  let effect = hoverEffect;
  if (hoverEffect === "auto") {
    effect = "none";
    if (position === "bottom") {
      effect = hasDatePill ? "fade" : "highlight";
    }
  }
  const hoverDay = hover ? Math.floor(hover.day) : null;
  return (
    <svg
      data-slot="gantt-axis"
      data-position={position}
      aria-hidden="true"
      width={plotWidth}
      height={height}
      className="absolute top-0 left-0 block overflow-hidden"
    >
      <rect x={0} y={0} width={plotWidth} height={height} fill="none" />
      {list.map((tier, row) => {
        const opacity = ganttTierOpacity(tier, targetDayWidth);
        const ticks = ganttTierTicks(
          tier,
          horizon.start,
          horizon.end,
          today,
          weekStartsOn,
        );
        const y = AXIS_PAD + row * TIER_ROW + TIER_ROW / 2;
        const visibleTicks = ticks.filter((t) => {
          const px = x(t.day);
          return px > -120 && px < plotWidth + 4;
        });
        const labelOf = (tick: (typeof visibleTicks)[number], i: number) =>
          formatLabel
            ? formatLabel(tick.date, tier)
            : ganttTickLabel(chart, tick.date, tier, i === 0);
        const shown = visibleTickDays(
          visibleTicks.map((tick, i) => {
            const px = x(tick.day);
            const start = Math.max(px, 0) + LABEL_INSET;
            return {
              day: tick.day,
              end: start + estimateLabelWidth(labelOf(tick, i)),
              pinned: px < 0,
              priority:
                tick.day === 0 ||
                (effect === "highlight" &&
                  hoverDay === tick.day &&
                  tier === "day"),
              start,
            };
          }),
        );
        return (
          <g
            key={tier}
            data-tier={tier}
            data-visible={opacity > 0 || undefined}
          >
            {visibleTicks.map((tick, i) => {
              const px = x(tick.day);
              const labelX = Math.max(px, 0) + LABEL_INSET;
              const isHovered =
                effect === "highlight" &&
                hoverDay === tick.day &&
                tier === "day";
              if (opacity <= 0 && !isHovered) {
                return null;
              }
              let fill: string = CHART_CHROME.label;
              let tickOpacity = opacity;
              if (
                effect === "fade" &&
                hover &&
                Math.abs(px - hover.x) < tickerHalfWidth
              ) {
                tickOpacity = 0;
              }
              if (effect === "highlight" && hover) {
                const d = Math.abs(px - hover.x);
                if (isHovered) {
                  fill = chartColorVar(activeLabelColor);
                  tickOpacity = 1;
                } else if (d < highlightRadius && nearbyLabelColor) {
                  fill = `color-mix(in oklab, ${chartColorVar(nearbyLabelColor)} ${Math.round((1 - d / highlightRadius) * 60)}%, ${CHART_CHROME.label})`;
                }
              }
              const text = labelOf(tick, i);
              return (
                <g
                  key={tick.day}
                  data-tick={tick.day}
                  opacity={tickOpacity}
                  className="transition-opacity duration-200 ease-out"
                >
                  <line
                    x1={px}
                    x2={px}
                    y1={y - 5}
                    y2={y + 5}
                    stroke={CHART_CHROME.grid}
                  />
                  {shown.has(tick.day) ? (
                    <text
                      x={labelX}
                      y={y}
                      dy="0.35em"
                      fill={fill}
                      className="text-xs tabular-nums"
                    >
                      {text}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Tick tiers above or below the rows. Ticks slide with the view; each tier fades in when its unit has room. */
export const GanttAxis = Object.assign(ganttPart(GanttAxisImpl), {
  ganttRegion: (props: Record<string, unknown>) => {
    const position = props.position === "top" ? "top" : "bottom";
    const tiers = Array.isArray(props.tiers)
      ? props.tiers.length
      : defaultTiers(position).length;
    return {
      height: AXIS_PAD * 2 + TIER_ROW * tiers,
      region: position === "top" ? "axis-top" : "axis-bottom",
    } as const;
  },
});
