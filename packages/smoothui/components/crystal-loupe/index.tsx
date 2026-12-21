"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 v=(p-cursor)*size;
 float R=max(1.,power*min(size.x,size.y));
 float r=length(v);
 vec2 n=v/max(r,1.);
 float edge=r/R;
 float roll=smoothstep(.57,1.0,edge);
 float curve=.58+.62*roll;
 vec2 q=cursor+v*curve/size;
 vec2 fringe=n*pow(roll,2.)*2.7/size;
 vec4 lens=readAt(q);
 lens.r=readAt(q+fringe).r;
 lens.b=readAt(q-fringe).b;
 float light=dot(n,normalize(vec2(-.66,-1.)));
 float border=exp(-abs(r-R+1.6)*.82);
 lens.rgb*=1.-.24*roll*(1.-max(0.,light));
 lens.rgb+=lens.a*border*(.09+.34*pow(max(0.,light),5.));
 vec4 base=readAt(p);
 float contact=exp(-abs(length(v-vec2(0.,3.))-R)*.37);
 base.rgb*=1.-.11*contact*smoothstep(R-.5,R+1.,r);
 vec4 c=mix(lens,base,smoothstep(R-1.1,R+.4,r));
 return c;
}
`;

export type CrystalLoupeProps = ComponentPropsWithRef<"div"> & {
  /** Photograph shown under the lens. */
  src: string;
  alt: string;
  /** Optional layout magnified with the photo. Keep controls in children. */
  artwork?: ReactNode;
  /** Optional cover placement within an editorial layout. */
  imageClassName?: string;
  /** Enable fallback painting of marked, single-line artwork. */
  markFallback?: boolean;
  /** Background styling for the captured layout. */
  sourceClassName?: string;
  /** Fraction of the shorter edge, from 0.09 to 0.45. */
  radius?: number;
  paused?: boolean;
};
export default function CrystalLoupe({
  children,
  className,
  src,
  alt,
  artwork,
  imageClassName,
  markFallback,
  sourceClassName,
  radius = 0.23,
  paused,
  ...props
}: CrystalLoupeProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 0,
    intensity: Math.min(0.45, Math.max(0.09, radius)),
    markFallback,
    paused,
    trigger: "move",
  });
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      <div
        ref={source}
        className={cn("absolute inset-0 -z-10", sourceClassName)}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn(
            "absolute inset-0 size-full object-cover",
            imageClassName,
          )}
          data-loupe-layer={markFallback ? "" : undefined}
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
