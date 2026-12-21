"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p-pointer*.39;
vec3 c=vec3(.012,.008,.045);
for(int i=0;i<20;i++){
 float z=fract((float(i)-t*1.8)/20.);
 float r=.054/(z+.035);
 float a=atan(q.y,q.x)+z*1.6+t*.21;
 float d=abs(length(q)*cos(mod(a,.785398)-.392699)-r);
 c+=(.5+.5*cos(vec3(0.,2.,4.)+z*7.+t*.41))*(.8*exp(-d*430.)+.14*exp(-d*63.))*(1.-z)*amount*1.8;
}
return c;
}
`;
export type IonTunnelProps = ComponentPropsWithRef<"div"> & {
  /** Relative depth, between 0.25 and 1.75. */
  depth?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function IonTunnel({
  children,
  className,
  depth = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: IonTunnelProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, depth)),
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
