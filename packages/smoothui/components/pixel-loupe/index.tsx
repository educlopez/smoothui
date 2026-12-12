"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 v=(p-cursor)*size;
 float radius=power*min(size.x,size.y);
 float unit=radius/7.5;
 vec2 idx=floor(v/unit+.5);
 vec2 f=abs(v/unit-idx)*unit;
 float d=length(max(abs(v)-radius+13.,0.))-13.;
 vec4 original=readAt(p);
 original.rgb*=1.-.28*exp(-abs(d)*.16);
 vec4 pixel=readAt(cursor+idx*unit*.32/size);
 float line=smoothstep(unit*.5-1.,unit*.5,max(f.x,f.y));
 pixel.rgb*=1.-.23*line;
 float crosshair=(1.-smoothstep(.4,1.3,abs(max(abs(v.x),abs(v.y))-unit*.5)));
 pixel.rgb=mix(pixel.rgb,vec3(pixel.a),max(crosshair,1.-smoothstep(.4,1.5,abs(d))));
 return mix(pixel,original,smoothstep(-.4,.9,d));
}
`;

export type PixelLoupeProps = ComponentPropsWithRef<"div"> & {
  /** Photograph shown under the lens. */
  src: string;
  alt: string;
  /** Optional layout magnified with the photo. Keep controls in children. */
  artwork?: ReactNode;
  /** Fraction of the shorter edge, from 0.09 to 0.45. */
  radius?: number;
  paused?: boolean;
};
export default function PixelLoupe({
  children,
  className,
  src,
  alt,
  artwork,
  radius = 0.23,
  paused,
  ...props
}: PixelLoupeProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 0,
    intensity: Math.min(0.45, Math.max(0.09, radius)),
    paused,
    trigger: "move",
  });
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      <div ref={source} className="absolute inset-0 -z-10">
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />
        {artwork}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <canvas ref={output} className="size-full opacity-0" />
      </div>
      {children}
    </div>
  );
}
