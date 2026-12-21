"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 pt=p*size;
 vec2 stepSize=vec2(7.,10.);
 vec2 tile=floor(pt/stepSize);
 vec2 center=(tile+.5)*stepSize/size;
 float edge=time*1.52-.26+sin(p.y*6.+time*6.)*.048;
 float dist=p.x-edge;
 vec4 base=textureLod(page,vec2(.015),2.);
 vec4 sampleColor=textureLod(page,center,2.);
 float ink=smoothstep(.035,.32,length(sampleColor.rgb-base.rgb));
 int index=int(noiseAt(tile+floor(time*17.))*6.);
 int masks[6]=int[6](31599,23530,10450,17473,11114,31727);
 vec2 f=fract(pt/stepSize);
 int bit=int(f.x*4.)+int(f.y*6.)*3;
 float dotPixel=float((masks[index]>>bit)&1)*step(f.x,.74)*step(f.y,.82);
 vec3 light=mix(vec3(.05,.46,.91),vec3(.24,.94,.79),noiseAt(tile));
 vec4 encoded=mix(base,vec4(light,1.),ink*dotPixel);
 float band=1.-smoothstep(.06,.27,abs(dist));
 encoded.rgb+=band*ink*.15*light;
 vec4 dormant=mix(base,sampleColor,.19*ink);
 return mix(readAt(p),mix(dormant,encoded,band),smoothstep(-.16,-.04,dist)*power);
}
`;

export type TypeScannerProps = ComponentPropsWithRef<"div"> & {
  /** Effect strength from zero to one. */
  intensity?: number;
  /** Change this key to replay without remounting the content. */
  replay?: number | string;
};
export default function TypeScanner({
  children,
  className,
  intensity = 1,
  replay,
  ...props
}: TypeScannerProps) {
  const { source, output } = useDrawableStage(shader, {
    duration: 1300,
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
