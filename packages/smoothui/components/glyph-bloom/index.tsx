"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
uniform sampler2D photo0;
// Five rows of three bits, from sparse marks to solid type.
const int ink[10]=int[10](0,8192,1040,448,1488,21973,31599,11962,31727,32767);
vec3 paint(vec2 uv){
 float aspect=size.x/size.y;
 vec2 dim=vec2(textureSize(photo0,0));
 float ratio=aspect*dim.y/dim.x;
 vec2 crop=min(vec2(1.),vec2(ratio,1./ratio));
 vec2 screen=vec2(aspect,1.);
 vec2 grid=vec2(clamp(size.x/9.,54.,174.));
 grid.y=grid.x/aspect*.695;
 vec2 cell=floor(uv*grid);
 vec2 center=(cell+.5)/grid;
 float seed=hash(cell);
 float r=length((center-.5)*screen)/length(screen);
 float p=smoothstep(0.,1.,amount);
 float front=p*.81-.155-r+(seed-.5)*.095;
 float heat=exp(-abs(front)*26.);
 vec2 normal=normalize((center-.5)*screen+.0001);
 vec2 q=uv+.045*normal*heat;
 vec3 photo=texture(photo0,(q-.5)*crop+.5).rgb;
 vec3 sampleColor=texture(photo0,(center-.5)*crop+.5).rgb;
 float luma=dot(sampleColor,vec3(.2126,.7152,.0722));
 float light=smoothstep(.12,.95,luma);
 int level=int(clamp(floor(light*8.6+seed*.85+heat*5.),0.,9.));
 vec2 local=fract(uv*grid)*vec2(4.,6.);
 ivec2 at=ivec2(floor(local));
 float mark=float((ink[level]>>(at.x+at.y*3))&1);
 mark*=1.-max(step(3.,local.x),step(5.,local.y));
 vec3 base=vec3(.014,.047,.061);
 vec3 dye=mix(vec3(.016,.65,.58),vec3(.87,1.,.59),light);
 vec3 printColor=base+light*dye*(.37+.97*mark);
 vec3 c=mix(photo,printColor,smoothstep(-.012,.012,front));
 return c+vec3(.44,1.,.68)*heat*(.16+.84*mark);
}
`;

export type GlyphBloomProps = ComponentPropsWithRef<"div"> & {
  /** CORS-enabled photograph. */
  src: string;
  alt: string;
  /** Set to true to print the image; false restores the photograph. */
  printed: boolean;
};

export default function GlyphBloom({
  src,
  alt,
  printed,
  className,
  children,
  ...props
}: GlyphBloomProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(
    shader,
    {
      amount: printed ? 1 : 0,
      grain: 0,
      interactive: false,
      paused: false,
      reduced: Boolean(reduced),
      speed: 0,
      sweep: true,
    },
    src,
  );
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden bg-muted", className)}
    >
      <img
        alt={alt}
        src={src}
        className={cn(
          "absolute inset-0 -z-10 size-full object-cover",
          printed && "contrast-150 grayscale",
        )}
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
