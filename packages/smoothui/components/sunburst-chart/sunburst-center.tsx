"use client";

import { ChartCenterStat } from "@repo/smoothui/components/chart";
import { withPolarLayer } from "@repo/smoothui/components/polar-chart";
import { cn } from "@repo/smoothui-utils";
import { ArrowUpLeft } from "lucide-react";
import { useSunburst } from "./sunburst-context";

export interface SunburstCenterProps {
  className?: string;
  /** Shrinks, then compacts, then truncates the value so it never leaves the hub. Defaults to true. */
  fit?: boolean;
  labelClassName?: string;
  valueClassName?: string;
}

/** The hub value stays small: it sits under the focused node's name. */
const HUB_MAX_FONT_SIZE = 14;

function SunburstCenterImpl({
  className,
  fit = true,
  valueClassName,
  labelClassName,
}: SunburstCenterProps) {
  const sun = useSunburst();
  const diameter = sun.ringWidth * 2;
  if (diameter <= 0 || !sun.focus) {
    return null;
  }
  const parent = sun.focus.parentId
    ? sun.focusById[sun.focus.parentId]
    : undefined;
  const content = (
    <ChartCenterStat
      radius={sun.ringWidth}
      fit={fit}
      maxFontSize={HUB_MAX_FONT_SIZE}
      adornment={
        parent ? (
          <ArrowUpLeft
            aria-hidden="true"
            className="size-3.5 text-muted-foreground"
          />
        ) : undefined
      }
      label={sun.focus.name}
      labelPosition="above"
      value={sun.format.value(sun.focus.value)}
      compactValue={sun.format.tick(sun.focus.value)}
      valueClassName={valueClassName}
      labelClassName={labelClassName}
    />
  );
  const shared = cn(
    "flex flex-col items-center justify-center rounded-full text-center",
    className,
  );
  return (
    <div
      data-slot="chart-sunburst-center"
      className="absolute inset-0 flex items-center justify-center"
    >
      {parent && sun.interactive ? (
        <button
          type="button"
          aria-label={sun.messages.sunburstZoomOut(parent.name)}
          onClick={() => sun.zoomTo(parent.id)}
          className={cn(
            shared,
            "pointer-events-auto bg-card transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing) hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
          )}
          style={{ height: diameter, width: diameter }}
        >
          {content}
        </button>
      ) : (
        <div className={shared} style={{ height: diameter, width: diameter }}>
          {content}
        </div>
      )}
    </div>
  );
}

/** The hub of a SunburstChart: the focused node and its value; once zoomed in, a button that zooms out one level. */
export const SunburstCenter = withPolarLayer(SunburstCenterImpl, "overlay");
