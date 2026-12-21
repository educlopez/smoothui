"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
uniform sampler2D photo0;
uniform sampler2D photo1;
vec2 cover(vec2 uv,ivec2 dims){
 float ratio=(size.x/size.y)/(float(dims.x)/float(dims.y));
 return (uv-.5)*min(vec2(1.),vec2(ratio,1./ratio))+.5;
}
vec3 paint(vec2 uv){
 float power=smoothstep(0.,.12,min(amount,1.-amount));
 // A shallow cylindrical lens. Its width follows the shorter side.
 float d=(uv.x-amount)*size.x/min(size.x,size.y);
 float depth=power*(1.-smoothstep(0.,.132,abs(d)));
 float normal=d*depth*13.;
 vec2 q=uv+vec2(-normal*.049*min(1.,size.y/size.x),(.5-uv.y)*depth*.072);
 vec2 shift=vec2(.006*normal,0.);
 vec2 a=cover(q,textureSize(photo0,0));
 vec2 b=cover(q,textureSize(photo1,0));
 vec3 first=vec3(texture(photo0,a+shift).r,texture(photo0,a).g,texture(photo0,a-shift).b);
 vec3 second=vec3(texture(photo1,b+shift).r,texture(photo1,b).g,texture(photo1,b-shift).b);
 float seam=max(fwidth(d),.0001);
 vec3 c=mix(second,first,smoothstep(-seam,seam,d));
 // Borrow the opposing photograph for a faint internal reflection.
 vec3 reflection=mix(first,second,step(0.,d));
 return mix(c,reflection,.12*depth*depth)*(1.-.085*depth);
}`;

export type RefractedCompareProps = ComponentPropsWithRef<"div"> & {
  /** Position from 0 to 1. */
  position?: number;
  /** Two CORS-enabled image URLs. */
  first: string;
  second: string;
  /** Accessible description of the pair. */
  description: string;
};

export default function RefractedCompare({
  className,
  children,
  position = 0.54,
  first,
  second,
  description,
  ...props
}: RefractedCompareProps) {
  const reduced = useReducedMotion();
  const amount = Math.max(0, Math.min(1, position));
  const canvas = useLightStage(
    shader,
    {
      amount,
      grain: 0,
      interactive: false,
      paused: true,
      reduced: Boolean(reduced),
      speed: 0,
    },
    first,
    second,
  );
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden bg-muted", className)}
    >
      <span className="sr-only">{description}</span>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <img
          src={first}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <img
          src={second}
          alt=""
          className="absolute inset-0 size-full object-cover"
          style={{ clipPath: `inset(0 ${100 - amount * 100}% 0 0)` }}
        />
      </div>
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
