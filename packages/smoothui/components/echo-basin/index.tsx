"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 offset=vec2(0);float slope=0.;
 for(int i=0;i<5;i++){
  float age=trail[i].z;
  if(age>1.85)continue;
  vec2 v=(p-trail[i].xy)*size;
  float r=length(v);
  float q=r-age*max(size.x,size.y)*.65;
  float envelope=exp(-pow(abs(q)/58.,2.))*smoothstep(0.,24.,r)*(1.-smoothstep(.2,1.85,age));
  float wave=(sin(q*.18)+.33*sin(q*.34))*envelope;
  offset+=wave*v/max(r,1.)*13.;
  slope+=cos(q*.18)*envelope;
 }
 vec4 c=readAt(p+offset*power/size);
 c.rgb*=1.+slope*power*.18;
 return c;
}
`;

export type EchoBasinProps = ComponentPropsWithRef<"div"> & {
  /** Effect strength from zero to one. */
  intensity?: number;
  /** Change this key to replay without remounting the content. */
  replay?: number | string;
};
export default function EchoBasin({
  children,
  className,
  intensity = 1,
  replay,
  ...props
}: EchoBasinProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 1850,
    intensity: Math.min(1, Math.max(0, intensity)),
    replay,
    trigger: "press",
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
