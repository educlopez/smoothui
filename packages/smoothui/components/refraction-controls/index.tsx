"use client";
import { cn } from "@repo/smoothui-utils";
import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useLightStage } from "../../lib/light-stage";

const shader = `
uniform sampler2D photo0;

vec3 scene(vec2 uv) {
  vec2 dims=vec2(textureSize(photo0,0));
  float a=(size.x/size.y)/(dims.x/dims.y);
  vec2 q=(uv-.5)*min(vec2(1.),vec2(a,1./a))+.5;
  return texture(photo0,clamp(q,0.,1.)).rgb;
}

float capsule(vec2 p, float halfWidth, float radius) {
  p.x-=clamp(p.x,-halfWidth,halfWidth);
  return length(p)-radius;
}

vec3 rail(vec3 c, vec2 p, float spot, float y, float unit) {
  float swell=exp(-pow((p.x-spot)/(.095*unit),2.));
  float bend=.009*unit*swell;
  float dist=capsule(vec2(p.x,p.y-y+bend),.30*size.x/size.y,.012*unit+.008*unit*swell);
  float track=1.-smoothstep(-.003,.003,dist);
  float filled=1.-smoothstep(spot-.010,spot+.010,p.x);
  return mix(c,mix(c*.80,brandRGB,filled),track);
}

vec3 well(vec3 c, vec2 p, float y, float unit) {
  float center=.14*unit;
  float rim=capsule(p-vec2(0.,y),center,.073*unit);
  float shell=1.-smoothstep(-.004,.004,rim);
  float swell=sin(detail*3.14159);
  float contact=mix(-center, center, detail);
  float body=capsule(p-vec2((contact-center)*.42,y),center*(.30+.7*detail),(.050+.009*swell)*unit);
  float fill=1.-smoothstep(-.004,.004,body);
  // Keep the unfilled well visible on both bright and dark photographs.
  float lightness=dot(c,vec3(.2126,.7152,.0722));
  vec3 recessed=mix(c,vec3(1.-smoothstep(.15,.55,lightness)),.32);
  vec3 panel=mix(recessed,successRGB,fill*smoothstep(.03,.78,detail));
  panel=mix(panel,vec3(1.),.22*exp(-abs(rim+.005)*115.));
  return mix(c,panel,shell*.88);
}

vec3 glass(vec3 under, vec2 uv, vec2 local, float radius, float stretch, float spot, float y, float unit, bool hasRail) {
  float extension=radius*(stretch-1.);
  vec2 e=(local-vec2(clamp(local.x,-extension,extension),0.))/radius;
  float r=length(e);
  if(r>1.021) return under;
  vec2 n=e/max(.001,r);
  float mask=1.-smoothstep(.97,1.02,r);
  float bevel=smoothstep(.57,1.,r);
  vec2 shift=e*radius*(.86*bevel-.41)*size.y/size;
  vec2 fringe=n*bevel*1.35/size;
  vec3 c=vec3(scene(uv+shift+fringe).r,scene(uv+shift).g,scene(uv+shift-fringe).b);
  vec2 sampled=(uv+shift-.5)*size/size.y;
  c=hasRail ? rail(c,sampled,spot,y,unit) : well(c,sampled,y,unit);
  if(!hasRail) c=mix(c,scene(uv+shift),.88);
  float facing=dot(n,normalize(vec2(-.73,.65)));
  float edge=exp(-abs(r-.94)*28.);
  float bright=pow(abs(facing),6.)*edge;
  c=mix(c,vec3(1.),.04+.62*bright+.08*edge);
  c*=1.-bevel*(.10-.07*facing);
  return mix(under,c,mask);
}

vec3 paint(vec2 uv) {
  vec3 c=scene(uv);
  vec2 p=(uv-.5)*size/size.y;
  float w=size.x/size.y;
  float unit=min(1.,w*.84);
  float left=-.30*w, right=.30*w;
  float spot=mix(left,right,amount);
  vec2 a=p-vec2(spot,.18);
  c=glass(rail(c,p,spot,.18,unit),uv,a,.073*unit,1.62,spot,.18,unit,true);

  float center=.14*unit;
  float toggle=mix(-center,center,detail);
  vec2 b=p-vec2(toggle,-.18);
  float mid=sin(detail*3.14159);
  return glass(well(c,p,-.18,unit),uv,b,.064*unit,1.52+mid*.40,spot,-.18,unit,false);
}
`;

export interface RefractionControlsProps {
  /** A CORS-enabled photograph that the lenses can sample. Decorative. */
  background: string;
  className?: string;
  enabled?: boolean;
  level?: number;
  onEnabledChange?: (enabled: boolean) => void;
  onLevelChange?: (level: number) => void;
  sliderLabel?: string;
  switchLabel?: string;
}

export default function RefractionControls({
  background,
  className,
  enabled,
  level,
  onEnabledChange,
  onLevelChange,
  sliderLabel = "Intensity",
  switchLabel = "Enable effect",
}: RefractionControlsProps) {
  const [internalLevel, setInternalLevel] = useState(38);
  const [internalEnabled, setInternalEnabled] = useState(false);
  const [fill, setFill] = useState(enabled ? 1 : 0);
  const reduced = Boolean(useReducedMotion());
  const checked = enabled ?? internalEnabled;
  const inputValue = level ?? internalLevel;
  const value = Number.isFinite(inputValue)
    ? Math.min(100, Math.max(0, inputValue))
    : 38;
  const toggleMotion = useSpring(checked ? 1 : 0, {
    damping: 26,
    stiffness: 280,
  });
  useEffect(() => {
    toggleMotion.set(checked ? 1 : 0);
  }, [checked, toggleMotion]);
  useMotionValueEvent(toggleMotion, "change", setFill);
  const canvas = useLightStage(
    shader,
    {
      amount: value / 100,
      detail: reduced ? Number(checked) : Math.min(1, Math.max(0, fill)),
      grain: 0,
      interactive: false,
      paused: true,
      reduced,
      speed: 0,
    },
    background,
  );

  return (
    <div
      className={cn(
        "relative isolate aspect-[1.65] w-full overflow-hidden rounded-3xl border border-border bg-muted",
        className,
      )}
    >
      <img
        alt=""
        className="pointer-events-none absolute inset-0 size-full object-cover"
        src={background}
      />
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-x-[20%] top-[32%] h-2 -translate-y-1/2 rounded-full bg-foreground/30 dark:bg-background/30">
          <div
            className="absolute inset-0 origin-left rounded-full bg-brand"
            style={{ transform: `scaleX(${value / 100})` }}
          />
          <div
            className="absolute top-1/2 h-8 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-input bg-card/60 shadow-sm backdrop-blur-md"
            style={{ left: `${value}%` }}
          />
        </div>
        <div
          className={cn(
            "absolute top-[68%] left-1/2 h-9 w-[6.25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-input bg-foreground/30 backdrop-blur-md dark:bg-background/30",
            checked && "bg-success/75 dark:bg-success/75",
          )}
        >
          <div
            className={cn(
              "absolute top-1 left-1 h-6 w-11 rounded-full border border-card/75 bg-card/80 shadow-sm motion-safe:transition-transform",
              checked && "translate-x-11",
            )}
          />
        </div>
        <canvas className="absolute inset-0 size-full opacity-0" ref={canvas} />
      </div>
      <input
        aria-label={sliderLabel}
        className="focus-ring absolute inset-x-[20%] top-[32%] m-0 h-11 w-[60%] -translate-y-1/2 cursor-ew-resize appearance-none rounded-full bg-transparent outline-none [&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none"
        max={100}
        min={0}
        type="range"
        value={value}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          setInternalLevel(next);
          onLevelChange?.(next);
        }}
      />
      <button
        aria-checked={checked}
        aria-label={switchLabel}
        className="focus-ring absolute top-[68%] left-1/2 h-11 w-28 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none"
        onClick={() => {
          setInternalEnabled(!checked);
          onEnabledChange?.(!checked);
        }}
        role="switch"
        type="button"
      />
    </div>
  );
}
