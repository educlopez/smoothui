"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float distanceTo(vec3 q){
 q.xz=rot(.52+time*.29+pointer.x*2.8)*q.xz;
 q.yz=rot(.45+.28*sin(time*.5)-pointer.y*2.4)*q.yz;
 float a=atan(q.z,q.x);
float ridges=.032*cos(15.*a)*smoothstep(.0,.42,length(q.xz));
return length(q)-.584-ridges-.088*amount*sin(q.y*7.+time*2.)*cos(4.*a);
}
vec3 material(vec3 p){
 vec2 e=vec2(.002,0.);
 vec3 n=normalize(vec3(distanceTo(p+e.xyy)-distanceTo(p-e.xyy),distanceTo(p+e.yxy)-distanceTo(p-e.yxy),distanceTo(p+e.yyx)-distanceTo(p-e.yyx)));
 float spec=pow(max(0.,dot(n,normalize(vec3(-.48,.65,.76)))),24.);
 vec3 c=mix(vec3(.31,.014,.078),vec3(1.,.46,.13),.5+.5*n.y);
return c*(.47+.75*abs(n.z))+vec3(1.,.38,.26)*pow(1.-abs(n.z),2.)+.88*spec;
}
vec3 paint(vec2 uv){
vec2 p=(uv-.5)*size/min(size.x,size.y);


vec3 ro=vec3(p*2.35,2.4);
vec3 pos=ro;
for(int i=0;i<48;i++){
 float d=distanceTo(pos);
 if(d<.001||pos.z< -1.3)break;
 pos.z-=d*.68;
}
vec3 sky=vec3(.028,.028,.052)*(1.12-.32*length(p))+.04*exp(-3.*length(p));
sky*=1.-.33*exp(-length((p+vec2(.02,.38))*vec2(4.,24.)));
if(pos.z< -1.3||distanceTo(pos)>.007)return sky;
return material(pos);
}
`;
export type PulseSeedProps = ComponentPropsWithRef<"div"> & {
  /** Relative energy, between 0.25 and 1.75. */
  energy?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function PulseSeed({
  children,
  className,
  energy = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: PulseSeedProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, energy)),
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
        "relative isolate overflow-hidden bg-linear-to-br from-muted via-info/20 to-primary",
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
