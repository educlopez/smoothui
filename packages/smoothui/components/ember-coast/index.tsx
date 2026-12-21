"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
// From a burnt-paper sky to an almost black tidal shelf.
vec3 paint(vec2 uv) {
 float aspect=size.x/size.y;
 float h=amount;
 float t=time*.36;
 vec2 p=vec2((uv.x-.5)*aspect,uv.y-h);
 float radius=min(.213,.29*aspect);
 vec2 sun=vec2((.125+pointer.x*.46)*aspect,radius*.79+pointer.y*.26+.021*sin(t));
 float r=length(p-sun);
 float haze=exp(-r*2.35);
 float weather=terrain(p*vec2(1.7,5.3)+vec2(t*.06,0.));
 vec3 sky=mix(vec3(1.,.51,.255),vec3(.18,.118,.24),pow(sat(p.y*1.6),.83));
 sky+=vec3(.7,.19,.04)*haze+.21*(weather-.46);
 float rim=1.-smoothstep(radius-.001,radius+.001,r);
 vec3 disc=mix(vec3(1.,.17,.035),vec3(1.,.99,.76),smoothstep(-.05,radius*1.42,p.y));
 sky=mix(sky,disc,rim);
 sky+=vec3(.09,.07,.03)*exp(-abs(r-radius)*42.);
 // Two headlands, separated by a channel under the sun.
 for(int i=0;i<3;i++){
   float k=float(i);
   float x=uv.x+pointer.x*(k+1.)*.018;
   float height=.075-k*.047+.26*pow(abs(x-.58)*1.6,2.);
   height+=.137*(terrain(vec2(x*6.+k*45.,k*7.))-.5);
   height+=.02*(noise(vec2(x*68.,k))-.5);
   vec3 land=mix(vec3(.68,.24,.21),vec3(.068,.042,.095),k*.49);
   land+=vec3(.28,.11,.058)*exp(-abs(p.x-sun.x)*4.);
   sky=mix(sky,land,1.-smoothstep(height-.002,height+.001,p.y));
 }
 if(p.y>=0.)return sky;
 float depth=-p.y/h;
 float z=1./(.23+depth);
 float x=(p.x-sun.x);
 vec2 q=vec2(x*5.*z,z*42.+t*3.);
 float wave=noise(q)+.55*noise(q*vec2(2.4,1.9)-t*3.1)+.26*noise(q*4.3+t);
 float d=abs(x+.16*(wave-.9)*(.42+depth)) / (radius*(.54+depth*.79));
 float glints=smoothstep(.72,1.22,wave-.34*d);
 vec3 sea=mix(vec3(.57,.184,.16),vec3(.025,.027,.077),smoothstep(-.13,.91,depth+.26*wave));
 sea+=vec3(.93,.25,.07)*exp(-d*1.62)*(.24+.87*wave);
 sea+=vec3(1.7,1.15,.42)*glints*exp(-d*d*.83);
 sea+=vec3(.34,.11,.09)*smoothstep(1.07,1.48,wave);
 return sea;
}`;

export type EmberCoastProps = ComponentPropsWithRef<"div"> & {
  /** Horizon from 0.19 to 0.57. */
  horizon?: number;
  /** Fine-pointer parallax. */
  interactive?: boolean;
  /** Freeze this composition. */
  paused?: boolean;
  /** Relative motion speed. */
  speed?: number;
  /** Grain intensity between 0 and 1. */
  grain?: number;
};

export default function EmberCoast({
  className,
  children,
  horizon = 0.37,
  interactive = true,
  paused = false,
  speed = 1,
  grain = 0.48,
  ...props
}: EmberCoastProps) {
  const reduced = useReducedMotion();
  const amount = Math.max(0.19, Math.min(0.57, horizon));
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
        "relative isolate overflow-hidden bg-linear-to-b from-destructive via-amber to-smooth-1000",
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
