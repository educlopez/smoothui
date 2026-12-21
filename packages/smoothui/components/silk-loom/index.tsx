"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
float a=2.7*p.x+1.6*p.y+.4*pointer.x;
float b=p.y+.21*cos(a+t*.59)+.12*sin(2.4*a-t*.41)+.2*pointer.y;
float u=b*(9.+amount*4.)+.7*sin(4.*a);
float light=.5+.5*cos(u);
vec3 c=mix(vec3(.115,.012,.075),vec3(.95,.18,.38),light);
c+=vec3(1.,.65,.43)*pow(.5+.5*sin(u+.5),9.)*.72;
return c*(.7+.3*cos(a*1.6-t*.28))+.023*sin(b*990.);
}
`;
export type SilkLoomProps = ComponentPropsWithRef<"div"> & {
  /** Relative pleats, between 0.25 and 1.75. */
  pleats?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function SilkLoom({
  children,
  className,
  pleats = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: SilkLoomProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, pleats)),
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
