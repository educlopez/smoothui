"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { useDrawableStage } from "../../lib/drawable-stage";

const shader = `
vec4 effect(vec2 p){
 vec2 v=(p-cursor)*size;
 float R=power*min(size.x,size.y);
 float r=length(v);
 vec2 n=v/max(r,1.);
 float edge=r/R;
 float roll=smoothstep(.78,1.,edge);
 vec2 q=cursor+v*mix(.49,.73,roll)/size;
 vec2 fringe=n*roll*1.35/size;
 vec4 lens=readAt(q);
 lens.r=readAt(q+fringe).r;
 lens.b=readAt(q-fringe).b;
 float light=dot(n,normalize(vec2(-.66,-1.)));
 float spec=pow(abs(light),7.);
 lens.rgb+=lens.a*(.065*max(0.,light)*edge+(.10+.58*spec)*exp(-abs(r-R+2.)*.88));
 lens.rgb*=1.-.19*roll*(1.-spec);
 vec4 back=readAt(p);
 back.rgb*=1.-.26*exp(-abs(length(v-vec2(1.,5.))-R)*.11);
 vec4 c=mix(lens,back,smoothstep(R-1.,R,r));
 float ring=1.-smoothstep(.2,1.1,abs(r-R-1.));
 c.rgb=mix(c.rgb,vec3(c.a),ring*(.28+spec*.56));
 float angle=atan(n.y,n.x);
 float tick=abs(fract(angle*12.7324+.5)-.5);
 float notch=1.-smoothstep(.03,.13,tick);
 float rim=step(R+4.,r)*step(r,R+8.);
 c.rgb=mix(c.rgb,vec3(c.a),notch*rim*.68);
 return c;
}
`;

export type CrystalLoupeProps = ComponentPropsWithRef<"div"> & {
  /** Photograph shown under the lens. */
  src: string;
  alt: string;
  /** Optional layout magnified with the photo. Keep controls in children. */
  artwork?: ReactNode;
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
  radius = 0.23,
  paused,
  ...props
}: CrystalLoupeProps) {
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
