"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec3 c=mix(vec3(.96,.88,.72),vec3(.48,.69,.74),uv.y);
float sun=length(p-vec2(.17,.18)-pointer*.09);
c+=vec3(.62,.44,.28)*(exp(-sun*4.)+1.-smoothstep(.084,.086,sun));
for(int i=0;i<6;i++){
 float k=float(i);
 float x=p.x+(pointer.x*.018+t*.002)*k;
 float h=.71-.118*k+.15*sin(x*2.9+2.*k)+.14*(terrain(vec2(x*5.,k))-.5);
 float trees=abs(fract(x*(210.-k*24.))-.5)*(.014+k*.012);
 float d=uv.y-h-trees*noise(vec2(x*151.,k));
 vec3 ink=mix(vec3(.53,.67,.67),vec3(.024,.12,.13),k*.2);
 ink+=amount*.33*smoothstep(.0,.21,-d);
 c=mix(c,ink,1.-smoothstep(-.002,.002,d));
}
return c;
}
`;
export type MistPinesProps = ComponentPropsWithRef<"div"> & {
  /** Relative mist, between 0.25 and 1.75. */
  mist?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function MistPines({
  children,
  className,
  mist = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: MistPinesProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, mist)),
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
