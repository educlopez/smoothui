"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);
float t=time*.52;
float unit=max(2.,floor(min(size.x,size.y)*amount/146.));
vec2 cell=floor(gl_FragCoord.xy/unit);
vec2 q=((cell+.5)*unit-.5*size)/min(size.x,size.y);
float threshold=0.;vec2 a=cell;
for(int j=0;j<3;j++){
vec2 bit=mod(a,2.);
threshold+=(2.*mod(bit.x+bit.y,2.)+bit.y)*exp2(-2.-float(2*j));
a=floor(a*.5);
}
float shade=.09+.44*(.5-q.y);
for(int i=0;i<5;i++){
float f=float(i),x=q.x+.27*pointer.x*f;
float y=.24-.145*f+.095*sin(x*5.+t+2.*f)+.037*sin(11.*x-t*1.9+f);
float h=y-q.y+.1*pointer.y;
if(h>0.)shade=.05+.85*exp(-h*12.)+.15*sin(t-f+x*7.);
}
float level=floor(3.*shade+threshold)/3.;
return mix(vec3(.015,.033,.116),mix(vec3(.19,.42,1.),vec3(.78,1.,.96),level*level),level);
}
`;
export type RasterSwellProps = ComponentPropsWithRef<"div"> & {
  /** Relative pixelSize, between 0.25 and 1.75. */
  pixelSize?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function RasterSwell({
  children,
  className,
  pixelSize = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: RasterSwellProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, pixelSize)),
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
