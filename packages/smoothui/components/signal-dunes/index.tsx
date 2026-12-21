"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec3 c=vec3(.009,.023,.052);
for(int i=0;i<34;i++){
 float z=float(i)/34.;
 float n=86.-z*53.;
 float x=(floor((p.x+pointer.x*.11)*n)+.5)/n;
 float y=.29-.69*z+(.056+.077*amount)*sin(x*6.+t+z*5.)+.047*cos(x*11.-t+z*4.)+pointer.y*z*.21;
 float d=length(vec2(p.x+pointer.x*.11-x,p.y-y));
 c+=mix(vec3(.05,.4,.92),vec3(.76,1.,.89),z)*(1.-smoothstep(.002+z*.003,.004+z*.003,d)+.12*exp(-d*72.));
}
return c;
}
`;
export type SignalDunesProps = ComponentPropsWithRef<"div"> & {
  /** Relative height, between 0.25 and 1.75. */
  height?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function SignalDunes({
  children,
  className,
  height = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: SignalDunesProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, height)),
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
