"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
// An anamorphic arc seen through vertical glass with cylindrical normals.
vec3 paint(vec2 uv){
 float aspect=size.x/size.y;
 float t=time*.38;
 vec2 p=(uv-.5)*vec2(aspect,1.);
 float pitch=clamp(amount,8.,80.);
 float col=uv.x*pitch;
 float facet=fract(col)-.5;
 float curve=asin(facet*1.91);
 float bend=.12*curve+.16*facet;
 float drift=.12*sin(t*.71)+pointer.x*.39;
 vec2 lens=p-vec2(drift,-.25+pointer.y*.36);
 lens.x+=bend*.47;
 lens.y+=curve*.115*(.72+sin(uv.x*5.+t)*.33);
 lens.x+=.12*sin(t+lens.y*3.);
 float theta=atan(lens.y,lens.x);
 float rad=length(lens*vec2(.81,1.13));
 float d=rad-.49-.075*sin(2.*theta+t);
 float caustic=.45+.55*pow(abs(facet)*2.,2.);
 float spectrum=sat(.5+.75*lens.x+.26*cos(theta+t)+.29*facet);
 vec3 hue=mix(vec3(.042,.073,1.),vec3(.27,.75,1.),smoothstep(.0,.36,spectrum));
 hue=mix(hue,vec3(.93,.42,.9),smoothstep(.36,.6,spectrum));
 hue=mix(hue,vec3(1.,.28,.055),smoothstep(.62,.85,spectrum));
 hue=mix(hue,vec3(1.,.91,.48),smoothstep(.85,1.,spectrum));
 vec3 c=vec3(.014,.019,.042);
 c+=hue*exp(-abs(d)*4.2)*(.53+.45*caustic);
 c+=hue*exp(-abs(d)*11.)*(.52+1.24*caustic);
 c+=mix(hue,vec3(1.),.68)*exp(-abs(d-.019)*39.)*.86;
 c+=hue*exp(-abs(d+.134)*24.)*.37;
 c*=.81+.28*facet+.29*cos(curve*3.+t*.62);
 float edge=pow(abs(facet)*2.,11.);
 c+=mix(hue,vec3(1.),.42)*edge*(.073+.45*exp(-abs(d)*5.));
 return c/(.84+.37*c);
}`;

export type ChromaVaultProps = ComponentPropsWithRef<"div"> & {
  /** Flutes from 10 to 72. */
  flutes?: number;
  /** Fine-pointer parallax. */
  interactive?: boolean;
  /** Freeze this composition. */
  paused?: boolean;
  /** Relative motion speed. */
  speed?: number;
  /** Grain intensity between 0 and 1. */
  grain?: number;
};

export default function ChromaVault({
  className,
  children,
  flutes = 36,
  interactive = true,
  paused = false,
  speed = 1,
  grain = 0.21,
  ...props
}: ChromaVaultProps) {
  const reduced = useReducedMotion();
  const amount = Math.max(10, Math.min(72, flutes));
  const canvas = useLightStage(shader, {
    amount,
    grain,
    interactive,
    paused,
    reduced: Boolean(reduced),
    speed,
  });
  return (
    <div
      {...props}
      className={cn(
        "relative isolate overflow-hidden bg-linear-to-b from-smooth-1000 via-info to-brand",
        className,
      )}
    >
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
