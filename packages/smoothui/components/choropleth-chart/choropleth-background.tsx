"use client";

import {
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
} from "@repo/smoothui/components/chart";
import { useChoropleth, withChoroplethLayer } from "./choropleth-context";

export interface ChoroplethBackgroundProps {
  /** Role of the pattern. Defaults to `muted`. */
  color?: ChartColor;
  /** Fade the pattern at the left and right edges. Defaults to true. */
  fadeHorizontal?: boolean;
  /** Horizontal fade zone, % per edge. Defaults to 10. */
  fadeHorizontalLength?: number;
  /** Fade the pattern at the top and bottom edges. Defaults to true. */
  fadeVertical?: boolean;
  /** Vertical fade zone, % per edge. Defaults to 10. */
  fadeVerticalLength?: number;
  /** Fade the pattern out while the camera is focused. Defaults to false. */
  hideOnFocus?: boolean;
  /** Opacity of the pattern. Defaults to 1. */
  opacity?: number;
  /** Pattern preset. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
}

function ChoroplethBackgroundImpl({
  pattern = "diagonal-up",
  color = "muted",
  opacity = 1,
  fadeHorizontal = true,
  fadeVertical = true,
  fadeHorizontalLength = 10,
  fadeVerticalLength = 10,
  hideOnFocus = false,
}: ChoroplethBackgroundProps) {
  const { chartId, width, height, margin, focusedKey } = useChoropleth();
  const id = `${chartId}-background`;
  const h = fadeHorizontal
    ? Math.min(50, Math.max(0, fadeHorizontalLength)) / 100
    : 0;
  const v = fadeVertical
    ? Math.min(50, Math.max(0, fadeVerticalLength)) / 100
    : 0;
  const hidden = hideOnFocus && focusedKey !== null;
  // Alpha masks: only the opacity of the stops matters, so the stop colour is the current colour.
  const stops = (fade: number) => (
    <>
      <stop
        offset={0}
        stopColor="currentColor"
        stopOpacity={fade > 0 ? 0 : 1}
      />
      <stop offset={fade} stopColor="currentColor" stopOpacity={1} />
      <stop offset={1 - fade} stopColor="currentColor" stopOpacity={1} />
      <stop
        offset={1}
        stopColor="currentColor"
        stopOpacity={fade > 0 ? 0 : 1}
      />
    </>
  );
  return (
    <svg
      width={width + margin.left + margin.right}
      height={height + margin.top + margin.bottom}
      className="absolute inset-0 block"
      aria-hidden="true"
    >
      <g
        transform={`translate(${margin.left},${margin.top})`}
        data-slot="choropleth-background"
        opacity={hidden ? 0 : 1}
        className="transition-opacity duration-200 ease-out"
      >
        <defs>
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={color}
            opacity={opacity}
          />
          <linearGradient id={`${id}-h`} x1="0" x2="1" y1="0" y2="0">
            {stops(h)}
          </linearGradient>
          <linearGradient id={`${id}-v`} x1="0" x2="0" y1="0" y2="1">
            {stops(v)}
          </linearGradient>
          <mask id={`${id}-mask-v`} style={{ maskType: "alpha" }}>
            <rect width={width} height={height} fill={`url(#${id}-v)`} />
          </mask>
          <mask id={`${id}-mask`} style={{ maskType: "alpha" }}>
            <rect
              width={width}
              height={height}
              fill={`url(#${id}-h)`}
              mask={`url(#${id}-mask-v)`}
            />
          </mask>
        </defs>
        <rect
          width={width}
          height={height}
          fill={chartPatternFill(`${id}-pattern`)}
          mask={`url(#${id}-mask)`}
        />
      </g>
    </svg>
  );
}

/** A static pattern behind the map; it does not zoom, pan or tilt with the camera. */
export const ChoroplethBackground = withChoroplethLayer(
  ChoroplethBackgroundImpl,
  "background",
);
