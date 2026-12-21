"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
// Raking light across an unglazed ceramic relief.
vec3 paint(vec2 uv){
 vec3 c=mix(vec3(.97,.955,.92),vec3(.59,.725,.91),uv.y);
 float t=time*.21;
 float x=(uv.x-.5)*clamp(size.x/size.y,.68,2.1);
 for(int i=0;i<6;i++){
  float k=float(i);
  float phase=k*1.74+t*(.24+k*.16);
  float u=x+pointer.x*k*.058;
  float crest=.795-k*.135+amount*(.17*sin(u*3.4+phase)+.053*cos(u*5.7-phase*1.7))+.04*u;
  crest+=pointer.y*k*.045;
  float d=crest-uv.y;
  float slope=amount*(.578*cos(u*3.4+phase)-.302*sin(u*5.7-phase*1.7))+.04;
  float rib=114.*(u*.59+uv.y*.46+.079*sin(phase+u*3.1)+d*.31);
  float thread=.5+.5*cos(rib*3.14);
  float tooth=pow(thread,3.)*(1.-smoothstep(.24,1.4,fwidth(rib)));
  float sunlight=smoothstep(-.52,.62,slope+.23*cos(phase+u*3.));
  float occlusion=exp(-max(0.,-d)*24.);
  c*=1.-vec3(.33,.25,.12)*occlusion;
  vec3 cool=mix(vec3(.18,.33,.62),vec3(.56,.71,.88),.35+.55*exp(-max(d,0.)*6.));
  vec3 ivory=mix(vec3(1.,.97,.885),vec3(.8,.87,.96),smoothstep(0.,.26,d));
  vec3 face=mix(cool,ivory,.18+.82*sunlight);
  face+=.1*(tooth-.28)*(.45+.55*sunlight);
  face+=vec3(.26,.205,.135)*exp(-max(0.,d)*48.);
  face=mix(face,vec3(.97,.963,.944),.4*(1.-k*.19));
  c=mix(c,face,smoothstep(-.001,.001,d));
 }
 return c;
}`;

export type PorcelainHillsProps = ComponentPropsWithRef<"div"> & {
  /** Relief from 0.05 to 1. */
  relief?: number;
  /** Fine-pointer parallax. */
  interactive?: boolean;
  /** Freeze this composition. */
  paused?: boolean;
  /** Relative motion speed. */
  speed?: number;
  /** Grain intensity between 0 and 1. */
  grain?: number;
};

export default function PorcelainHills({
  className,
  children,
  relief = 0.68,
  interactive = true,
  paused = false,
  speed = 1,
  grain = 0.3,
  ...props
}: PorcelainHillsProps) {
  const reduced = useReducedMotion();
  const amount = Math.max(0.05, Math.min(1, relief));
  const canvas = useLightStage(shader, {
    amount,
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
        "relative isolate overflow-hidden bg-linear-to-b from-smooth-100 via-card to-info",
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
