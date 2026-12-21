"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec3 c=vec3(.97,.89,.76);
for(int i=0;i<5;i++){
 float k=float(i);
 vec2 q=p-vec2(.51*sin(k*2.7),.38-k*.235)-pointer*.052*k;
 float a=atan(q.y,q.x)+.16*cos(t*.56+k);
 float f=fract(a*(4.+amount*4.));
 float d=length(q)-.42+.015*abs(f-.5);
 c*=1.-.33*exp(-abs(d)*22.);
 vec3 ink=.59+.38*cos(vec3(0.,1.4,2.1)+k*1.73);
 c=mix(c,ink*(.65+.37*f+.12*sin(a)),1.-smoothstep(-.002,.002,d));
}
return c;
}
`;
export type PaperFansProps = ComponentPropsWithRef<"div"> & {
  /** Relative folds, between 0.25 and 1.75. */
  folds?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function PaperFans({
  children,
  className,
  folds = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: PaperFansProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, folds)),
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
