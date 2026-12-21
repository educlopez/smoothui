"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
p=mat2(.84,-.54,.54,.84)*p;
p.y*=1.32;
vec2 cell=floor(p*15.),q=fract(p*15.)-.5;
float w=length(cell-15.*pointer+vec2(4.*sin(t),2.*cos(t)));
float h=sin(w*.77-2.*t)*amount*.5;
q.y+=.19*h;
vec2 b=abs(q)-vec2(.41,.37-.12*h);
float edge=length(max(b,0.))+min(0.,max(b.x,b.y))-.063;
float light=sat(.48+.48*h+.16*q.y+.15*sin(cell.x*.27+t));
vec3 base=vec3(.044,.075,.096);
vec3 tile=mix(vec3(.07,.22,.29),vec3(.64,1.,.94),light*light);
tile+=.34*exp(-abs(edge+.04)*58.)*max(0.,q.y-q.x);
return mix(tile,base,smoothstep(-.032,0.,edge));
}
`;
export type CeramicTideProps = ComponentPropsWithRef<"div"> & {
  /** Relative lift, between 0.25 and 1.75. */
  lift?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function CeramicTide({
  children,
  className,
  lift = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: CeramicTideProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, lift)),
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
