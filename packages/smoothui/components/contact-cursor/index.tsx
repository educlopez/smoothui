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
 float d=max(abs(v.x)*.79,abs(v.y));
vec3 ink=vec3(.036);
if(abs(v.y)>.82&&abs(v.y)<.94&&fract(v.x*4.)>.42)ink=photo;
vec3 film=mix(ink,sampleAt(center+(uv-center)*.62),1.-step(.78,d));
return mix(photo*.53,film,1.-smoothstep(.99,1.,d));
}
`;
export type ContactCursorProps = ComponentPropsWithRef<"div"> & {
  src: string;
  alt: string;
  /** Fraction of the shorter edge, from 0.09 to 0.45. */
  radius?: number;
  paused?: boolean;
};
export default function ContactCursor({
  children,
  className,
  src,
  alt,
  radius = 0.23,
  paused = false,
  ...props
}: ContactCursorProps) {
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
