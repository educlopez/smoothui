"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 grid=p*(33.+amount*38.);
vec2 cell=floor(grid);
vec2 q=cell/(33.+amount*38.)+pointer*.21;
float h=terrain(q*2.3+vec2(t*.17,-t*.04));
float v=floor((h+.055*hash(cell))*8.)/8.;
vec3 c=mix(vec3(.015,.026,.13),vec3(.125,.33,1.),smoothstep(.2,.52,v));
c=mix(c,vec3(.58,1.,.82),smoothstep(.52,.78,v));
return c*(.85+.15*step(.07,min(fract(grid.x),fract(grid.y))));
}
`;
export type PixelDeltaProps = ComponentPropsWithRef<"div"> & {
  /** Relative resolution, between 0.25 and 1.75. */
  resolution?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function PixelDelta({
  children,
  className,
  resolution = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: PixelDeltaProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, resolution)),
    grain,
    interactive,
    paused,
    reduced: Boolean(reduced),
    speed,
  });
  return (
    <div
      {...props}
      className={cn(
        "relative isolate overflow-hidden bg-linear-to-br from-muted via-info/20 to-primary",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <canvas className="size-full opacity-0" ref={canvas} />
      </div>
      {children}
    </div>
  );
}
