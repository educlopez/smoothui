"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p*4.+pointer;
float light=0.;
for(int i=1;i<=5;i++){
 float k=float(i);
 q+=.67*vec2(sin(q.y*1.35+t*.7+k),cos(q.x*1.14-t*.6+k));
 light+=.21*exp(-abs(sin(q.x+q.y)) * 14.);
}
float d=terrain(q*.44);
vec3 sea=mix(vec3(.008,.21,.38),vec3(.04,.91,.83),sat(uv.y*.7+d*.55-.08));
return sea+vec3(.94,1.,.79)*(pow(light,1.35)*amount*3.+d*.17);
}
`;
export type LagoonFloorProps = ComponentPropsWithRef<"div"> & {
  /** Relative refraction, between 0.25 and 1.75. */
  refraction?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function LagoonFloor({
  children,
  className,
  refraction = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: LagoonFloorProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, refraction)),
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
