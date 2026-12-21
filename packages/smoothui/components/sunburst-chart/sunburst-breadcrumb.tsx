"use client";

import { withPolarLayer } from "@repo/smoothui/components/polar-chart";
import { cn } from "@repo/smoothui-utils";
import { ChevronRight } from "lucide-react";
import type * as React from "react";
import { useSunburst } from "./sunburst-context";

export interface SunburstBreadcrumbProps extends React.ComponentProps<"nav"> {
  /** Custom trail built with `useSunburstBreadcrumbItems()`. Defaults to a trail of buttons, root to focus. */
  children?: React.ReactNode;
}

function SunburstBreadcrumbImpl({
  className,
  children,
  ...props
}: SunburstBreadcrumbProps) {
  const sun = useSunburst();
  return (
    <nav
      {...props}
      data-slot="chart-sunburst-breadcrumb"
      aria-label={props["aria-label"] ?? sun.messages.sunburstBreadcrumb}
      className={cn("w-full", className)}
    >
      {children ?? (
        <ol className="flex flex-wrap items-center justify-center gap-1 text-sm">
          {sun.breadcrumb.map((item, index) => (
            <li key={item.id} className="flex items-center gap-1">
              {index > 0 && (
                <ChevronRight
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground"
                />
              )}
              {item.isCurrent ? (
                <span
                  aria-current="page"
                  className="font-medium text-foreground"
                >
                  {item.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => sun.zoomTo(item.id)}
                  className="rounded-sm text-muted-foreground underline-offset-4 transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing) hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
                >
                  {item.label}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}

/** The trail above a SunburstChart, from the root to the focus; each earlier step zooms back out to it. */
export const SunburstBreadcrumb = withPolarLayer(
  SunburstBreadcrumbImpl,
  "before",
);
