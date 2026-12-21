"use client";
import { cn } from "@repo/smoothui-utils";
import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
uniform sampler2D photo0;
uniform sampler2D photo1;

vec2 cover(vec2 uv,ivec2 dims) {
  float ratio=(size.x/size.y)/(float(dims.x)/float(dims.y));
  return (uv-.5)*min(vec2(1.),vec2(ratio,1./ratio))+.5;
}

vec2 turn(vec2 p,float a) {
  float s=sin(a), c=cos(a);
  return mat2(c,s,-s,c)*p;
}

vec3 photo(sampler2D image, vec2 uv) {
  return texture(image,cover(clamp(uv,0.,1.),textureSize(image,0))).rgb;
}

vec2 distort(vec2 p,float power) {
  vec2 q=turn(p,power*2.7*exp(-dot(p,p)*51.));
  vec2 secondary=q-vec2(-.058,.026);
  q+= (turn(secondary,-power*2.1*exp(-dot(secondary,secondary)*96.))-secondary)*.53;
  vec2 f=vec2(noise(q*20.+vec2(2.4,time*.9)),noise(q*19.+vec2(time*.8,7.2)))-.5;
  return q+f*power*.065*exp(-dot(p,p)*43.);
}

vec3 paint(vec2 uv) {
  vec2 aspect=size/min(size.x,size.y);
  float t=reverse>.5 ? 1.-clamp(amount,0.,1.) : clamp(amount,0.,1.);
  vec2 hover=vec2(.5)+pointer;
  vec2 seed=vec2(.5)+originPoint;
  vec2 p=(uv-hover)*aspect;
  vec2 s=(uv-seed)*aspect;
  float power=clamp(detail,0.,1.);
  vec2 q=power>.015 ? hover+distort(p,power)/aspect : uv;
  if(t>.997 || t<.003) {
    vec3 settled=amount>.5 ? photo(photo1,q) : photo(photo0,q);
    if(power>.015 && dot(p,p)<.21) {
      vec2 fringe=(q-uv)*.21;
      settled.r=amount>.5 ? photo(photo1,q+fringe).r : photo(photo0,q+fringe).r;
      settled.b=amount>.5 ? photo(photo1,q-fringe).b : photo(photo0,q-fringe).b;
    }
    return settled;
  }

  float puddle=smoothstep(.0,.21,t);
  float flood=smoothstep(.42,.99,t);
  float radius=length(s);
  float angle=atan(s.y,s.x);
  float wobble=sin(angle*5.+t*19.)*.014+sin(angle*3.-t*23.)*.020;
  float lobes=(noise(s*19.+vec2(t*4.6,-t*2.6))-.5)*.069;
  float liquid=(.021+.102*puddle)-radius+(wobble+lobes)*puddle;
  vec2 field=uv*17.+vec2(t*1.1,t*1.4);
  vec2 curl=vec2(noise(field*.68),noise(field*.64+7.6))-.5;
  float marbling=terrain(field+curl*2.1);
  float arrival=clamp(marbling*.70+radius*.17,.08,.92);
  float film=(flood-arrival)*.37;
  float front=max(liquid,film);
  float edge=smoothstep(-.003,.003,front);
  float skin=exp(-abs(front)*240.) * smoothstep(.015,.1,t) * (1.-smoothstep(.88,1.,t));
  vec2 normal=s/max(radius,.015);
  vec2 lens=(normal*skin*.023+curl*.032*sin(flood*3.14159))/aspect;
  vec2 inside=seed+distort(s,.32*puddle)/aspect+lens;
  vec3 before=reverse>.5 ? photo(photo1,q-lens*.55) : photo(photo0,q-lens*.55);
  vec3 after=reverse>.5 ? photo(photo0,mix(inside,uv,flood)+lens) : photo(photo1,mix(inside,uv,flood)+lens);
  float rim=.55+.45*sin(angle*2.2+marbling*11.);
  vec3 color=mix(before,after,edge);
  color=mix(color,vec3(1.,.96,.79),skin*rim*.83);
  return color;
}
`;

interface Photo {
  alt: string;
  src: string;
}

export interface CurrentCardProps {
  className?: string;
  first: Photo;
  onPhotoChange?: (showSecond: boolean) => void;
  second: Photo;
  showSecond?: boolean;
}

export default function CurrentCard({
  first,
  second,
  className,
  showSecond,
  onPhotoChange,
}: CurrentCardProps) {
  const [changed, setChanged] = useState(false);
  const [pressure, setPressure] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const calm = useRef<ReturnType<typeof setTimeout>>(undefined);
  const press = useRef<{ x: number; y: number }>(null);
  const ignoreClick = useRef(false);
  const reduced = Boolean(useReducedMotion());
  const alternate = showSecond ?? changed;
  const spring = useSpring(0, { damping: 22, stiffness: 200 });
  useMotionValueEvent(spring, "change", setPressure);
  useEffect(() => () => clearTimeout(calm.current), []);

  const canvas = useLightStage(
    shader,
    {
      amount: alternate ? 1 : 0,
      detail: reduced ? 0 : pressure,
      grain: 0,
      interactive: false,
      origin,
      paused: false,
      position,
      reduced,
      reverse: !alternate,
      speed: pressure > 0.015 ? 0.65 : 0,
      sweep: true,
    },
    first.src,
    second.src,
  );
  const next = () => {
    setChanged(!alternate);
    onPhotoChange?.(!alternate);
  };
  const place = (event: PointerEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = 0.5 - (event.clientY - bounds.top) / bounds.height;
    setPosition({
      x: Math.max(-0.5, Math.min(0.5, x)),
      y: Math.max(-0.5, Math.min(0.5, y)),
    });
  };
  return (
    <button
      aria-label="Change photograph"
      aria-description={alternate ? second.alt : first.alt}
      aria-pressed={alternate}
      data-stirring={pressure > 0.015}
      className={cn(
        "focus-ring relative block aspect-[4/5] w-full touch-pan-y overflow-hidden rounded-3xl bg-muted shadow-sm outline-none",
        className,
      )}
      onClick={(event) => {
        if (event.detail !== 0 && ignoreClick.current) {
          ignoreClick.current = false;
          return;
        }
        if (!reduced && event.detail === 0) {
          setPosition({ x: 0, y: 0 });
        }
        setOrigin(event.detail === 0 ? { x: 0, y: 0 } : position);
        next();
      }}
      onPointerCancel={() => {
        press.current = null;
        spring.set(0);
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) {
          return;
        }
        ignoreClick.current = false;
        press.current = { x: event.clientX, y: event.clientY };
        if (!reduced) {
          place(event);
        }
      }}
      onPointerLeave={() => {
        press.current = null;
        spring.set(0);
      }}
      onPointerMove={(event) => {
        if (
          press.current &&
          Math.hypot(
            event.clientX - press.current.x,
            event.clientY - press.current.y,
          ) > 8
        ) {
          ignoreClick.current = true;
        }
        if (event.pointerType === "mouse" && !reduced) {
          place(event);
          spring.set(1);
          clearTimeout(calm.current);
          calm.current = setTimeout(() => spring.set(0), 95);
        }
      }}
      onPointerUp={() => {
        press.current = null;
      }}
      type="button"
    >
      <div className="pointer-events-none absolute inset-0 select-none">
        <img
          alt={alternate ? second.alt : first.alt}
          className="absolute inset-0 size-full object-cover"
          draggable={false}
          src={alternate ? second.src : first.src}
        />
        <canvas
          className="pointer-events-none absolute inset-0 size-full opacity-0"
          ref={canvas}
        />
      </div>
    </button>
  );
}
