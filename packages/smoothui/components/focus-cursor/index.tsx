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
 vec3 blur=vec3(0.);
for(int i=0;i<24;i++){
 float k=float(i);
 blur+=sampleAt(uv+.004*sqrt(k)*vec2(cos(k*2.4),sin(k*2.4))/scale);
}
return mix(blur/24.*.73,photo,1.-smoothstep(.76,1.19,r))+.46*exp(-abs(1.-r)*166.);
}
`;
export type FocusCursorProps = ComponentPropsWithRef<"div"> & {
  src: string;
  alt: string;
  /** Fraction of the shorter edge, from 0.09 to 0.45. */
  radius?: number;
  paused?: boolean;
};
export default function FocusCursor({
  children,
  className,
  src,
  alt,
  radius = 0.23,
  paused = false,
  ...props
}: FocusCursorProps) {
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
