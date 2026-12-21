"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p-pointer*.2;
q=mat2(.91,-.41,.41,.91)*q;
q.y*=1.83;
float r=length(q);
float a=atan(q.y,q.x)+log(r+.08)*(2.+amount)-t*.14;
float v=terrain(vec2(cos(a),sin(a))*3.+r*5.);
float dust=hash(gl_FragCoord.xy);
float arm=pow(.5+.5*cos(3.*a+v*5.),2.);
float fog=(arm+.31)*v*exp(-r*3.);
return vec3(.034,.009,.067)+vec3(1.,.46,.3)*fog*(1.9+6.*pow(dust,6.))+vec3(1.,.82,.54)*exp(-r*12.)*2.+step(.998,dust)*.56;
}
`;
export type VelvetOrbitProps = ComponentPropsWithRef<"div"> & {
  /** Relative spiral, between 0.25 and 1.75. */
  spiral?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function VelvetOrbit({
  children,
  className,
  spiral = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: VelvetOrbitProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, spiral)),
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
