"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p-pointer*.18;
float y=q.y-.22*amount+abs(q.x)*.89;
float n=terrain(vec2(q.x*4.+t*.21,q.y*2.-t*.2));
float v=exp(-abs(y)*5.);
vec3 sky=mix(vec3(.04,.04,.22),vec3(.44,.33,1.),exp(-y*2.7));
sky+=vec3(.85,.44,.19)*v*(.6+n);
vec3 face=mix(vec3(.025,.01,.09),vec3(.84,.24,.14),exp(y*8.)*(.65-.34*tanh(q.x*19.)));
return mix(face,sky,smoothstep(-.003,.003,y))+.37*pow(v,16.);
}
`;
export type PeakHaloProps = ComponentPropsWithRef<"div"> & {
  /** Relative height, between 0.25 and 1.75. */
  height?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function PeakHalo({
  children,
  className,
  height = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: PeakHaloProps) {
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
