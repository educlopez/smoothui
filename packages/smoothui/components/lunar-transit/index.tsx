"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
vec2 q=p-pointer*.22;
float r=length(q);
float a=atan(q.y,q.x);
float h=terrain(vec2(cos(a),sin(a))*4.+t*.1);
float outer=exp(-abs(r-.264)*(11.-7.*h));
float disk=length(q-vec2(.016*sin(t),-.009));
vec3 sky=vec3(.012,.013,.046)+vec3(.47,.35,.92)*outer*amount;
sky+=vec3(.82,.76,1.)*exp(-abs(r-.266)*223.)*1.6;
sky+=step(.998,hash(floor(gl_FragCoord.xy/2.)))*.45;
return mix(vec3(.008,.007,.022)+.024*h,sky,smoothstep(.259,.262,disk));
}
`;
export type LunarTransitProps = ComponentPropsWithRef<"div"> & {
  /** Relative corona, between 0.25 and 1.75. */
  corona?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function LunarTransit({
  children,
  className,
  corona = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: LunarTransitProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, corona)),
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
