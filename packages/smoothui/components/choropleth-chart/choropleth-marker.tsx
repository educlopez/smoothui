"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  useInView,
} from "@repo/smoothui/components/chart";
import { motion } from "motion/react";
import * as React from "react";
import { EASE_LINEAR } from "../../lib/animation";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
import { useChoropleth, withChoroplethLayer } from "./choropleth-context";
import { useAutoPlayLimit } from "./use-auto-play-limit";

/** One ripple of the marker pulse, in seconds: the 1s ceiling of a decorative loop. */
const PULSE_DURATION = 1;

export interface ChoroplethMarkerProps {
  /** Fill role. Defaults to `foreground`. */
  color?: ChartColor;
  /** `[longitude, latitude]`. */
  coordinates: [number, number];
  /** Outer glow blur in pixels; 0 turns it off. Defaults to 0. */
  glow?: number;
  /** Name shown in the tooltip and announced. */
  label: string;
  /** Ripple ring: on hover, always (it stops after five seconds), or never. Off under reduced motion. Defaults to `hover`. */
  pulse?: "none" | "hover" | "always";
  /** Marker shape; `pin` puts its tip on the coordinate. Defaults to `circle`. */
  shape?: "circle" | "triangle" | "square" | "diamond" | "pin";
  /** Always draw the label beside the marker. Defaults to false. */
  showLabel?: boolean;
  /** Size in pixels; it stays the same while the map zooms. Defaults to 9. */
  size?: number;
  /** Outline role. Omit for no outline. */
  stroke?: ChartColor;
  /** Outline width, with `stroke`. Defaults to 1.5. */
  strokeWidth?: number;
}

function shapePath(
  shape: NonNullable<ChoroplethMarkerProps["shape"]>,
  s: number,
): string {
  const h = s / 2;
  switch (shape) {
    case "square":
      return `M${-h},${-h}H${h}V${h}H${-h}Z`;
    case "diamond":
      return `M0,${-h * 1.25}L${h * 1.25},0L0,${h * 1.25}L${-h * 1.25},0Z`;
    case "triangle":
      return `M0,${-h * 1.2}L${h * 1.15},${h * 0.85}L${-h * 1.15},${h * 0.85}Z`;
    case "pin": {
      // A teardrop whose tip sits on the coordinate.
      const r = h * 1.1;
      const cy = -r * 2.2;
      return `M0,0C${-r * 0.4},${cy + r * 1.3} ${-r},${cy + r * 0.8} ${-r},${cy}A${r},${r} 0 1,1 ${r},${cy}C${r},${cy + r * 0.8} ${r * 0.4},${cy + r * 1.3} 0,0Z`;
    }
    default:
      return `M${-h},0a${h},${h} 0 1,0 ${s},0a${h},${h} 0 1,0 ${-s},0`;
  }
}

function ChoroplethMarkerImpl({
  coordinates,
  label,
  shape = "circle",
  size = 9,
  color = "foreground",
  stroke,
  strokeWidth = 1.5,
  pulse = "hover",
  glow = 0,
  showLabel = false,
}: ChoroplethMarkerProps) {
  const chart = useChoropleth();
  const {
    projection,
    toScreen,
    active,
    setActive,
    setPointer,
    focusedKey,
    clickToZoom,
    focusPoint,
    reset,
    consumeDrag,
    motion: m,
    chartId,
  } = chart;
  const reducedMotion = useHydrationSafeReducedMotion();
  const ref = React.useRef<SVGGElement>(null);
  const inView = useInView(ref);
  const key = `marker:${label}:${coordinates.join(",")}`;
  const projected = projection(coordinates);
  const hovered = active?.kind === "marker" && active.key === key;
  const running =
    !(m.reduced || reducedMotion) &&
    inView &&
    (pulse === "always" || (pulse === "hover" && hovered));
  const expired = useAutoPlayLimit(running, hovered);
  if (!projected) {
    return null;
  }
  const [x, y] = toScreen(projected as [number, number]);
  if (!(Number.isFinite(x) && Number.isFinite(y))) {
    return null;
  }
  const paint = chartColorVar(color);
  const glowId = `${chartId}-glow-${label.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ringY = shape === "pin" ? -size * 1.2 : 0;
  const d = shapePath(shape, size);

  return (
    <g
      ref={ref}
      data-mark="marker"
      data-label={label}
      transform={`translate(${x},${y})`}
      className={clickToZoom ? "cursor-pointer" : undefined}
      onPointerMove={() => {
        if (focusedKey !== null && focusedKey !== key) {
          return;
        }
        setPointer([x + chart.margin.left, y + chart.margin.top]);
        setActive({ key, kind: "marker", label, point: [x, y] });
      }}
      onPointerLeave={() => {
        setActive(null);
        setPointer(null);
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (consumeDrag() || !clickToZoom) {
          return;
        }
        if (focusedKey === key) {
          reset();
        } else {
          focusPoint(coordinates, key);
        }
      }}
    >
      {glow > 0 ? (
        <>
          <defs>
            <filter id={glowId} x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation={glow / 2} />
            </filter>
          </defs>
          <path
            d={d}
            fill={paint}
            filter={`url(#${glowId})`}
            opacity={0.8}
            pointerEvents="none"
          />
        </>
      ) : null}
      {running && !expired ? (
        <motion.circle
          data-slot="choropleth-marker-pulse"
          cx={0}
          cy={ringY}
          fill="none"
          stroke={paint}
          strokeWidth={1.5}
          r={size / 2}
          initial={{ opacity: 0.6, scale: 1 }}
          animate={{ opacity: 0, scale: 3.6 }}
          transition={{
            duration: PULSE_DURATION,
            ease: EASE_LINEAR,
            repeat: Number.POSITIVE_INFINITY,
          }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          pointerEvents="none"
        />
      ) : null}
      <path
        d={d}
        fill={paint}
        stroke={stroke ? chartColorVar(stroke) : undefined}
        strokeWidth={stroke ? strokeWidth : undefined}
      />
      {/* A larger transparent target, so a small marker is easy to hover. */}
      <circle cx={0} cy={ringY} r={Math.max(size, 12)} fill="transparent" />
      {showLabel ? (
        <text
          x={size}
          y={ringY}
          dominantBaseline="central"
          fill={CHART_CHROME.foreground}
          className="font-medium text-xs"
          pointerEvents="none"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}

/** A point on the map; it keeps its size while the map zooms. */
export const ChoroplethMarker = withChoroplethLayer(
  ChoroplethMarkerImpl,
  "screen",
);
