"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec3 heat(float v){
 vec3 c=mix(vec3(.82,.93,1.),vec3(.12,.48,.95),smoothstep(.0,.25,v));
 c=mix(c,vec3(.98,.86,.38),smoothstep(.24,.48,v));
 c=mix(c,vec3(1.,.32,.08),smoothstep(.48,.69,v));
 return mix(c,vec3(.72,.035,.01),smoothstep(.69,.98,v));
}
vec4 effect(vec2 p){
 float lod=4.5-2.*time;
 float value=dot(textureLod(page,p,lod).rgb,vec3(.21,.72,.07));
 float base=dot(textureLod(page,vec2(.02),4.).rgb,vec3(.21,.72,.07));
 float hot=clamp(abs(value-base)*2.1,0.,1.);
 float front=1.-smoothstep(-.13,.14,(time-.26)*1.95-p.y*.66-p.x*.21-hot*.17);
 float t=clamp(hot+.08*sin(p.y*13.+time*9.),0.,1.);
 return mix(readAt(p),vec4(heat(t),1.),clamp(front*power,0.,1.));
}
`;

export type ThermalPrintProps = ComponentPropsWithRef<"div"> & {
  /** Effect strength from zero to one. */
  intensity?: number;
  /** Change this key to replay without remounting the content. */
  replay?: number | string;
};
export default function ThermalPrint({
  children,
  className,
  intensity = 1,
  replay,
  ...props
}: ThermalPrintProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 1550,
    intensity: Math.min(1, Math.max(0, intensity)),
    replay,
    trigger: "reveal",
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
