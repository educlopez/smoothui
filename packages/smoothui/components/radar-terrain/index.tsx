"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p*2.35+pointer*.35;
float v=terrain(q+vec2(t*.09,.3*sin(t*.17)));
float h=v*(12.+amount*13.);
float line=abs(fract(h)-.5)/max(fwidth(h),.001);
float sweep=exp(-abs(v-(.48+.32*sin(t*.71)))*26.);
vec3 ink=mix(vec3(.02,.16,.13),vec3(.58,.98,.44),v);
return vec3(.009,.058,.052)+ink*(1.-smoothstep(.25,1.22,line))*(1.12+sweep)+sweep*vec3(.12,.38,.04);
}
`;
export type RadarTerrainProps = ComponentPropsWithRef<"div"> & {
  /** Relative density, between 0.25 and 1.75. */
  density?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function RadarTerrain({
  children,
  className,
  density = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: RadarTerrainProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, density)),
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
