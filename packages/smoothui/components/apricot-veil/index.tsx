"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
p-=pointer*.18;
vec2 q=p;
for(int j=0;j<3;j++){
float a=float(j);
q+=.113*vec2(sin(4.7*q.y+t*.68+a*2.),cos(q.x*5.-t*.79+a*.9));
}
float f=q.x+.145*sin(5.*q.y+1.7+t*.74)+.05*cos(q.y*9.+t);
float r=exp(-pow(abs(f+.14)*8.,1.62));
float s=exp(-pow(abs(f-.48)*7.,1.35));
float v=exp(-pow(abs(q.y+.31+q.x*.42)*6.,1.58));
float fade=1.-smoothstep(-.32,.36,p.y);
vec3 cream=vec3(1.,.976,.949);
vec3 col=mix(cream,vec3(1.,.58,.35),sat((.73*r+.66*v+.14)*fade*amount));
return mix(col,vec3(.99,.74,.38),sat(.62*s*fade*amount));
}
`;
export type ApricotVeilProps = ComponentPropsWithRef<"div"> & {
  /** Relative warmth, between 0.25 and 1.75. */
  warmth?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function ApricotVeil({
  children,
  className,
  warmth = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: ApricotVeilProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, warmth)),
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
