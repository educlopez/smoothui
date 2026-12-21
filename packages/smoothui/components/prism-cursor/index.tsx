"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
uniform sampler2D photo0;
vec3 sampleAt(vec2 uv){
 vec2 dim=vec2(textureSize(photo0,0));
 float ratio=size.x*dim.y/(size.y*dim.x);
 vec2 crop=min(vec2(1.),vec2(ratio,1./ratio));
 return texture(photo0,(uv-.5)*crop+.5).rgb;
}
vec3 paint(vec2 uv){
 vec2 scale=size/min(size.x,size.y);
 vec2 center=pointer+.5;
 vec2 v=(uv-center)*scale/amount;
 float r=length(v);
 float inside=1.-smoothstep(.988,1.,r);
 vec3 photo=sampleAt(uv);
 float d=abs(v.x)+abs(v.y);
vec2 s=sign(v);
vec2 q=center+(uv-center)*.62+s*amount*.22/scale;
vec3 c=sampleAt(q);
c.r=sampleAt(q+s*.012).r;
c.b=sampleAt(q-s*.012).b;
c+=.13*s.y-.07*s.x+.29*exp(-abs(1.-d)*44.);
return mix(photo,c,1.-smoothstep(.99,1.,d));
}
`;
export type PrismCursorProps = ComponentPropsWithRef<"div"> & {
  src: string;
  alt: string;
  /** Fraction of the shorter edge, from 0.09 to 0.45. */
  radius?: number;
  paused?: boolean;
};
export default function PrismCursor({
  children,
  className,
  src,
  alt,
  radius = 0.23,
  paused = false,
  ...props
}: PrismCursorProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(
    shader,
    {
      amount: Math.min(0.45, Math.max(0.09, radius)),
      grain: 0,
      interactive: true,
      paused,
      reduced: Boolean(reduced),
      speed: 0,
    },
    src,
  );
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      <img
        alt={alt}
        src={src}
        className="absolute inset-0 -z-10 size-full object-cover"
      />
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
