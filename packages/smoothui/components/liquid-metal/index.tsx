"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useLightStage } from "../../lib/light-stage";
import { FALLBACKS } from "./fallback";

export type LiquidMetalVariant = "chrome" | "gold" | "mercury" | "oil";

export interface LiquidMetalProps {
  /** Content rendered above the metal surface, or clipped to it when `maskText` is on. */
  children?: ReactNode;
  className?: string;
  /** Strength of the domain warp. `0` is an almost flat sheet, `2` is molten. */
  distortion?: number;
  /** Clip the material to the shape of the text instead of filling the box. */
  maskText?: boolean;
  /** Freeze the surface on its current frame. */
  paused?: boolean;
  /** Let the pointer push the flow field around. */
  pointerInfluence?: boolean;
  /** Time multiplier for the flow. */
  speed?: number;
  variant?: LiquidMetalVariant;
}

const shader = `
// Warp a sheet along its own tangent. A studio horizon and two strip lights
// are reflected at different roughnesses in the resulting folds.
vec3 paint(vec2 uv){
 vec2 p=(uv-.5)*size/min(size.x,size.y);
 float t=time*.36;
 vec2 v=p-pointer*size/min(size.x,size.y);
 p-=v*exp(-dot(v,v)*7.)*.52;
 p=mat2(.86,.51,-.51,.86)*p*2.7;
 for(int i=1;i<=5;i++){
   float k=float(i);
   p+=amount*.76/k*vec2(sin(k*p.y+t+.35*k),cos(k*p.x-t*.78+k));
 }
 float a=p.x+.63*p.y+.45*sin(2.*p.y+t)+.38*cos(p.x*1.6-t);
 float h=sin(a*2.1+.2*t);
 float b=.08+.64*pow(.5+.5*h,.56);
 b*=.18+.82*smoothstep(-.47,-.28,h);
 b+=.63*exp(-abs(h+.2)*7.)+.39*exp(-abs(h-.8)*12.);
 b+=.34*exp(-abs(h+.54)*48.);
 vec3 c=vec3(b)*vec3(.94,.97,1.)+.04;
 if(finish==1)c=vec3(1.25,.84,.38)*b+vec3(.07,.025,0.)+smoothstep(.85,1.3,b)*.47;
 if(finish==2)c=vec3(.60,.82,1.)*pow(b,1.46)+.05;
 if(finish==3)c=b*(.68+.46*cos(a*3.+vec3(.2,2.,4.)+t))+.07;
 return c;
}`;

const finishes = { chrome: 0, gold: 1, mercury: 2, oil: 3 };
const inks = {
  chrome: "--color-smooth-500",
  gold: "--color-warning",
  mercury: "--color-info",
  oil: "--color-brand",
};
export default function LiquidMetal(props: LiquidMetalProps) {
  if (!props.maskText) {
    return <Sheet {...props} />;
  }
  const { children, className, variant = "chrome" } = props;
  return (
    <span
      className={cn("inline-block bg-clip-text text-transparent", className)}
      style={{
        backgroundImage: `linear-gradient(112deg,var(--color-foreground),var(${inks[variant]}),var(--color-background),var(${inks[variant]}),var(--color-foreground))`,
      }}
    >
      {children}
    </span>
  );
}
function Sheet({
  children,
  className,
  distortion = 1,

  paused = false,
  pointerInfluence = true,
  speed = 1,
  variant = "chrome",
}: LiquidMetalProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(
    `const int finish=${finishes[variant]};\n${shader}`,
    {
      amount: Math.min(2, Math.max(0, distortion)),
      grain: 0.08,
      interactive: pointerInfluence,
      paused,
      reduced: Boolean(reduced),
      speed,
    },
  );

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-smooth-800 via-smooth-100 to-smooth-600",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-center bg-cover"
        style={{ backgroundImage: `url(${FALLBACKS[variant]})` }}
      >
        <canvas className="size-full opacity-0" ref={canvas} />
      </div>
      {children}
    </div>
  );
}
