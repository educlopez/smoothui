"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useLightStage } from "../../lib/light-stage";
import { FALLBACK } from "./fallback";

const shader = `
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float distanceTo(vec3 q){
 q.xz=rot(.52+time*.29+pointer.x*2.8)*q.xz;
 q.yz=rot(.45+.28*sin(time*.5)-pointer.y*2.4)*q.yz;
 q.xy=rot(q.z*(1.+amount)+.42*sin(time*.45))*q.xy;
return length(vec2(length(q.xy*vec2(.79,1.31))-.55,q.z+.19*sin(3.*atan(q.y,q.x))))-.174;
}
vec3 material(vec3 p){
 vec2 e=vec2(.002,0.);
 vec3 n=normalize(vec3(distanceTo(p+e.xyy)-distanceTo(p-e.xyy),distanceTo(p+e.yxy)-distanceTo(p-e.yxy),distanceTo(p+e.yyx)-distanceTo(p-e.yyx)));
 float spec=pow(max(0.,dot(n,normalize(vec3(-.48,.65,.76)))),24.);
 float h=reflect(vec3(0.,0.,-1.),n).y;
float b=.46+.39*sin(h*5.+.8)+.39*exp(-abs(h-.64)*19.)-.19*exp(-abs(h+.06)*34.);
return vec3(.92,.97,1.)*b+vec3(.16,.095,.028)*pow(1.-abs(n.z),2.);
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
export type MercuryKnotProps = ComponentPropsWithRef<"div"> & {
  /** Relative twist, between 0.25 and 1.75. */
  twist?: number;
  grain?: number;
  interactive?: boolean;
  paused?: boolean;
  speed?: number;
};
export default function MercuryKnot({
  children,
  className,
  twist = 1,
  grain = 0.23,
  interactive = true,
  paused = false,
  speed = 1,
  ...props
}: MercuryKnotProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(shader, {
    amount: Math.min(1.75, Math.max(0.25, twist)),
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
        className="pointer-events-none absolute inset-0 -z-10 bg-center bg-contain bg-smooth-1000 bg-no-repeat dark:bg-smooth-50"
        style={{ backgroundImage: `url(${FALLBACK})` }}
      >
        <canvas className="size-full opacity-0" ref={canvas} />
      </div>
      {children}
    </div>
  );
}
