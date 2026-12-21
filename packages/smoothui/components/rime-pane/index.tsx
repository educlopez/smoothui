"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 pt=p*size;
 float clear=0.;
 for(int i=0;i<12;i++){
  float age=trail[i].z;
  float life=(1.-smoothstep(.18,2.25,age));
  float r=length(pt-trail[i].xy*size);
  clear=max(clear,(1.-smoothstep(20.,95.,r))*life);
 }
 float grain=noiseAt(floor(pt*1.6));
 float ice=clamp(1.-clear+(grain-.5)*.24,0.,1.)*power;
 vec2 jitter=vec2(grain,noiseAt(pt+72.))-.5;
 vec4 c=textureLod(page,p+jitter*ice*23./size,ice*3.6);
 c.rgb=mix(c.rgb,vec3(c.a),.24*ice)+c.a*ice*(grain-.5)*.13;
 return c;
}
`;

export type RimePaneProps = ComponentPropsWithRef<"div"> & {
  /** Effect strength from zero to one. */
  intensity?: number;
  /** Freeze the field at the centre. */ paused?: boolean;
};
export default function RimePane({
  children,
  className,
  intensity = 1,
  paused,
  ...props
}: RimePaneProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 2350,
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
