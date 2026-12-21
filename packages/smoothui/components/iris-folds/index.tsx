"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
p+=pointer*vec2(.13,.14);
float f=p.x+.23*sin(4.*p.y+t*.61)+.14*sin(4.3*p.x+3.1*p.y-t*.46)+.085*cos(p.y*8.+t);
float bend=sin(5.*f+2.1*p.y-t*.6);
float haze=1.-smoothstep(-.47,.36,p.y+.065*bend);
float rim=exp(-pow(abs(f-.13)*12.,1.6));
float silk=exp(-pow(abs(f+.22)*5.,1.6));
float glow=exp(-pow(abs(f+.54)*6.,1.7));
vec3 col=mix(vec3(.975,.97,1.),vec3(.57,.46,.99),sat(haze*amount*(.17+.77*rim+.8*silk)));
return mix(col,vec3(.995,.82,.945),glow*haze);
}
`;
export type IrisFoldsProps = ComponentPropsWithRef<"div"> & {
  /** Relative pleats, between 0.25 and 1.75. */
  pleats?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function IrisFolds({
  children,
  className,
  pleats = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: IrisFoldsProps) {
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
