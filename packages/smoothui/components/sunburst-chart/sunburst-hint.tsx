"use client";

import { withPolarLayer } from "@repo/smoothui/components/polar-chart";
import { cn } from "@repo/smoothui-utils";
import type * as React from "react";
import { useSunburst } from "./sunburst-context";
import type { SunburstArc, SunburstFocus } from "./sunburst-partition";

export interface SunburstHintRenderProps {
  focus: SunburstFocus;
  /** The default text: the active path and value, or how to zoom. */
  hintText: string;
  hoveredArc?: SunburstArc;
}

export interface SunburstHintProps {
  /** Custom content, or a function of the hint state. */
  children?:
    | React.ReactNode
    | ((props: SunburstHintRenderProps) => React.ReactNode);
  className?: string;
}

function SunburstHintImpl({ children, className }: SunburstHintProps) {
  const sun = useSunburst();
  const hovered =
    sun.hoveredIndex === null ? undefined : sun.arcs[sun.hoveredIndex];
  const isRoot = !sun.focus?.parentId;
  let hintText = isRoot
    ? sun.messages.sunburstHint
    : sun.messages.sunburstHintZoomed;
  if (hovered) {
    const path = [...hovered.ancestorIds, hovered.id]
      .map((id) => sun.focusById[id])
      .filter((n) => n && n.depth > 0)
      .map((n) => n.name)
      .join(" / ");
    hintText = `${path} · ${sun.format.value(hovered.value)}`;
  }
  return (
    <p
      data-slot="chart-sunburst-hint"
      aria-hidden="true"
      className={cn(
        "min-h-5 text-center text-muted-foreground text-sm",
        className,
      )}
    >
      {typeof children === "function"
        ? children({ focus: sun.focus, hintText, hoveredArc: hovered })
        : (children ?? hintText)}
    </p>
  );
}

/** A line under a SunburstChart: the active path and value, or how to zoom in and out. */
export const SunburstHint = withPolarLayer(SunburstHintImpl, "after");
