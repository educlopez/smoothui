"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 pt=p*size;
 float pitch=clamp(min(size.x,size.y)/14.,15.,32.);
 vec2 id=floor(pt/pitch),mid=(id+.5)*pitch;
 vec2 v=mid-cursor*size;
 float r=length(v);
 float gain=(1.-smoothstep(15.,pitch*6.8,r))*power;
 float n=noiseAt(id);
 vec2 shift=gain*(v*.32+(vec2(n,noiseAt(id.yx+1.))-.5)*pitch*2.);
 vec2 cell=fract(pt/pitch);
 vec2 edge=min(cell,1.-cell)*pitch;
 float lip=1.-smoothstep(.0,1.2,min(edge.x,edge.y));
 vec4 c=readAt(p+shift/size);
 c.rgb*=1.+gain*((n-.5)*.19+lip*.22);
 return c;
}
`;

export type FacetDriftProps = ComponentPropsWithRef<"div"> & {
  /** Effect strength from zero to one. */
  intensity?: number;
  /** Freeze the field at the centre. */ paused?: boolean;
};
export default function FacetDrift({
  children,
  className,
  intensity = 1,
  paused,
  ...props
}: FacetDriftProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 0,
    intensity: Math.min(1, Math.max(0, intensity)),
    paused,
    trigger: "move",
  });
  return (
    <div
      {...props}
      className={cn(
        "group/drawable relative isolate overflow-hidden",
        className,
      )}
    >
      <div
        ref={source}
        className="relative h-full w-full focus-within:opacity-100!"
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 group-focus-within/drawable:invisible"
      >
        <canvas
          ref={output}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
      </div>
    </div>
  );
}
