"use client";
import { cn } from "@repo/shadcn-ui/lib/utils";
import ApricotVeil from "@repo/smoothui/components/apricot-veil";
import { useId } from "react";

// Preserve the shader's motion and grain, using its green channel as a
// density mask. CSS repaints the pigment when the accent changes.
export function AccentVeil({
  className,
  speed,
  warmth,
  grain,
}: {
  className?: string;
  speed: number;
  warmth: number;
  grain: number;
}) {
  const id = useId();
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 isolate overflow-hidden bg-brand/5",
        className,
      )}
      data-landing-material="apricot-veil"
    >
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <filter
            id={id}
            colorInterpolationFilters="sRGB"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -2 0 0 2"
              result="density"
            />
            <feFlood floodColor="var(--color-brand)" />
            <feComposite in2="density" operator="in" />
          </filter>
        </defs>
      </svg>
      <ApricotVeil
        interactive={false}
        grain={grain}
        speed={speed}
        warmth={warmth}
        className="size-full bg-none"
        style={{ filter: `url(#${id})` }}
      />
    </div>
  );
}
