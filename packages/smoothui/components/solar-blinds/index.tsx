"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
float n=12.+amount*20.;
float f=fract(p.x*n);
vec2 q=p-vec2(.12*sin(t*.5),.08*cos(t*.62))-pointer*.32;
q.x+=(pow(f,3.)-.5)*.11;
q.y+=.051*sin(3.*f+p.x*4.);
float r=length(q);
vec3 c=mix(vec3(.25,.095,.33),vec3(1.,.59,.23),exp(-r*1.9));
c=mix(c,mix(vec3(1.,.19,.04),vec3(1.,.99,.64),sat(q.y*1.6+.54)),1.-smoothstep(.28,.29,r));
return c*(.83+.28*f)+.18*pow(1.-f,9.);
}
`;
export type SolarBlindsProps = ComponentPropsWithRef<"div"> & {
  /** Relative ribs, between 0.25 and 1.75. */
  ribs?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function SolarBlinds({
  children,
  className,
  ribs = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: SolarBlindsProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, ribs)),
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
