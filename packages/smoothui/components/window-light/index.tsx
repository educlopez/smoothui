"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

export type WindowLightProps = ComponentPropsWithRef<"div"> & {
  /** Direction of the projected light in degrees. */
  angle?: number;
  /** Width of the opening between slats, from 0 to 1. */
  openness?: number;
  /** CSS color for the reflected edge of the light. */
  tint?: string;
  interactive?: boolean;
  /** Add a softly focused foreground frond on a separate parallax plane. */
  foliage?: boolean;
};
const shader = `
float leaf(vec2 p,float turn){
 p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
 float stem=p.y+.44*p.x*p.x;
 float u=abs(stem);
 float s=p.x+u*.53+.33*u*u;
 float gap=abs(fract(s*14.+.17*sin(21.*s))-.5);
 float reach=.32*sqrt(sat(1.-s*s*1.35));
 float pen=.012+.024*abs(p.x);
 float shade=(1.-smoothstep(.15,.55,gap))*(1.-smoothstep(reach-pen,reach+pen,u));
 return max(shade,1.-smoothstep(0.,pen,abs(stem)))*smoothstep(-.05,.08,s)*(1.-smoothstep(.79,.9,s));
}
vec3 paint(vec2 uv){
 vec2 p=(uv-.5)*vec2(size.x/size.y,1.);
 vec2 q=p-pointer*.065;
 float a=detail-1.57;
 float y=dot(q,vec2(sin(a),cos(a)))+.08*q.x*q.x;
 float edge=abs(fract(y*6.)-.5);
 float pen=.054+.09*uv.x;
 float sun=1.-smoothstep(amount*.46-pen,amount*.46+pen,edge);
 sun*=smoothstep(.014,.063,abs(q.x-.19*q.y+.29));
 float pool=exp(-dot(q-vec2(.24,.14),q-vec2(.24,.14))*1.78);
 vec3 c=mix(vec3(.26,.185,.17),vec3(.78,.515,.365),pool);
 if(foliage){
 vec2 v=vec2(.56-uv.x+.5,.03+uv.y)-pointer*.15;
 float palm=max(leaf(v-vec2(0.,.04),-.52),leaf(v-vec2(-.21,.13),-1.11));
 sun*=1.-.86*palm;
 c*=1.-.29*palm;
 }
 c+=vec3(.54,.51,.405)*sun*(pool*.74+.36);
 return c+(.048*noise(p*350.)-.024);
}`;
export default function WindowLight({
  children,
  className,
  angle = 63,
  openness = 0.67,
  foliage = false,
  tint = "var(--color-warning)",
  interactive = true,
  ...props
}: WindowLightProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(`const bool foliage=${foliage};\n${shader}`, {
    amount: Math.min(1, Math.max(0, openness)),
    detail: (angle * Math.PI) / 180,
    grain: 0.25,
    interactive,
    paused: false,
    reduced: Boolean(reduced),
    speed: 0,
  });
  return (
    <div
      {...props}
      className={cn(
        "relative isolate overflow-hidden bg-linear-to-br from-warning/30 to-muted",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <canvas className="size-full opacity-0" ref={canvas} />
        <div
          className="absolute inset-0 opacity-20 mix-blend-color"
          style={{ backgroundColor: tint }}
        />
      </div>
      {children}
    </div>
  );
}
