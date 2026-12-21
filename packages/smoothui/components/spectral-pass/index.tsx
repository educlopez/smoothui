"use client";

import { cn } from "@repo/smoothui-utils";
import { Aperture, Orbit } from "lucide-react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { EASE_IN_OUT, EASE_OUT } from "../../lib/animation";
import { useLightStage } from "../../lib/light-stage";
import { spectralDiffraction } from "./diffraction";

export interface SpectralMember {
  id: string;
  name: string;
  number: string;
  portrait?: string;
  title: string;
}
export interface SpectralPassProps {
  className?: string;
  collection: string;
  members: readonly SpectralMember[];
  onSelect?: (member: SpectralMember) => void;
}

const lines = Array.from({ length: 28 }, (_, layer) => {
  const offset = layer * 4.1;
  return `M-8 ${54 + offset}Q92 ${10 + offset} 155 ${67 + offset}T286 ${66 + offset}Q335 ${65 + offset} 410 ${8 + offset}`;
});

function PlateEngraving() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full text-current"
      preserveAspectRatio="none"
      viewBox="0 0 400 250"
    >
      <defs>
        <pattern
          id={`${id}-dots`}
          width="3.3"
          height="3.3"
          patternUnits="userSpaceOnUse"
        >
          <circle cx=".8" cy=".8" r=".51" fill="currentColor" />
        </pattern>
        <filter id={`${id}-plate`} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            baseFrequency=".67 .83"
            numOctaves="3"
            seed="41"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <linearGradient id={`${id}-hatch`} x1="0" x2="1" y2="1">
          <stop stopColor="var(--color-info)" stopOpacity=".56" />
          <stop offset="1" stopColor="var(--color-brand)" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <rect
        width="400"
        height="250"
        filter={`url(#${id}-plate)`}
        opacity=".26"
        style={{ mixBlendMode: "multiply" }}
      />
      <path
        d="M0 66 44 58 76 74 103 55 130 84 167 72 201 104 231 75 252 96 283 51 318 76 352 54 400 59V155H0Z"
        fill={`url(#${id}-hatch)`}
        opacity=".38"
      />
      <path
        d="M0 96 59 83 92 94 122 83 171 105 205 92 245 116 278 89 326 108 371 91 400 101V147H0Z"
        fill="var(--color-info)"
        opacity=".16"
      />
      <path
        d="M0 121Q114 84 218 123T400 105V166H0Z"
        fill={`url(#${id}-dots)`}
        opacity=".21"
      />
      <g fill="none" stroke="currentColor" strokeWidth=".66" opacity=".22">
        {lines.map((path) => (
          <path d={path} key={path} />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth=".56" opacity=".30">
        <path d="M16 19H384V231H16Z M11 24H389V226H11Z" />
        <path d="M22 212H378M22 216H378M22 220H378" />
        <path d="M269 67v66m5-62v63m39-72v73m5-73v74m-46-53q21 56 43-5m-66 37 93-15" />
      </g>
      <path
        d="M360 69h28v91h-8v28h-20v-38h-8v-45h8z"
        fill={`url(#${id}-dots)`}
        opacity=".56"
      />
      <path
        d="M13 44h71v5H13zm0 7h57v2H13zm0 143h44v8H13z"
        fill={`url(#${id}-dots)`}
        opacity=".33"
      />
    </svg>
  );
}

export default function SpectralPass({
  className,
  collection,
  members,
  onSelect,
}: SpectralPassProps) {
  const [picked, setPicked] = useState(0);
  const [busy, setBusy] = useState(false);
  const [covered, setCovered] = useState(false);
  const rendering = useRef(false);
  const motionTask = useRef<ReturnType<typeof animate> | null>(null);
  const reduced = useReducedMotion();
  const shift = useMotionValue(103);
  const x = useSpring(50, { damping: 32, stiffness: 280 });
  const y = useSpring(50, { damping: 32, stiffness: 280 });
  const tiltX = useTransform(y, [0, 100], [5, -5]);
  const tiltY = useTransform(x, [0, 100], [-6, 6]);
  const optics = useLightStage(spectralDiffraction, {
    amount: 1,
    grain: 0.09,
    interactive: true,
    paused: false,
    reduced: Boolean(reduced),
    speed: 0,
  });
  const sleeveY = useMotionTemplate`${shift}%`;
  const sleeveOpacity = useTransform(
    shift,
    [28, 73, 101, 103],
    [1, 0.96, 0.22, 0],
  );
  const inset = useTransform(shift, [28, 64, 103], [6, 2, 0]);
  const rotate = useTransform(shift, [28, 62, 103], [-1.3, 0.7, 0]);

  const member = members[picked];
  useEffect(() => () => motionTask.current?.stop(), []);

  const run = (index: number, replay = false) => {
    const next = members[index];
    if (!next || (!replay && index === picked) || rendering.current) {
      return;
    }
    if (reduced) {
      setPicked(index);
      if (!replay) {
        onSelect?.(next);
      }
      return;
    }
    rendering.current = true;
    setBusy(true);
    motionTask.current = animate(shift, 28, {
      duration: 0.31,
      ease: EASE_IN_OUT,
      onComplete: () => {
        setCovered(true);
        setPicked(index);
        if (!replay) {
          onSelect?.(next);
        }
        motionTask.current = animate(shift, [28, 28, 103], {
          duration: 0.65,
          ease: [EASE_IN_OUT, EASE_OUT],
          onComplete: () => {
            rendering.current = false;
            setCovered(false);
            setBusy(false);
          },
          times: [0, 0.42, 1],
        });
      },
    });
  };
  if (!member) {
    return null;
  }

  return (
    <section
      aria-label={collection}
      className={cn("w-full max-w-[24.5rem]", className)}
      data-spectral-busy={busy}
    >
      <div
        className="relative isolate aspect-[1.65]"
        data-spectral-plate=""
        onPointerLeave={() => {
          x.set(50);
          y.set(50);
        }}
        onPointerMove={(event) => {
          if (reduced || event.pointerType !== "mouse") {
            return;
          }
          const bounds = event.currentTarget.getBoundingClientRect();
          x.set(((event.clientX - bounds.left) * 100) / bounds.width);
          y.set(((event.clientY - bounds.top) * 100) / bounds.height);
        }}
      >
        <motion.div
          className="absolute inset-0 isolate overflow-hidden rounded-xl border border-foreground/23 bg-on-brand text-success-foreground shadow-[0_2px_3px_var(--color-btn-drop),0_20px_40px_var(--color-btn-drop)]"
          style={{
            rotate,
            rotateX: tiltX,
            rotateY: tiltY,
            transformPerspective: 920,
            y: inset,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 [background:linear-gradient(112deg,color-mix(in_oklch,var(--color-info)_42%,var(--color-on-brand)),color-mix(in_oklch,var(--color-success)_15%,var(--color-on-brand))_47%,color-mix(in_oklch,var(--color-brand)_30%,var(--color-on-brand)))]"
          />
          <canvas
            className="pointer-events-none absolute inset-0 size-full opacity-0"
            data-spectral-optic=""
            inert
            ref={optics}
          />
          <PlateEngraving />
          <div className="absolute inset-0 z-[1] grid grid-rows-[auto_1fr_auto] gap-1 px-[5%] pt-[4%] pb-[3.5%]">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-[0.66rem] leading-tight sm:text-[0.74rem]">
                {collection}
                <br />
                <span className="font-normal opacity-75">
                  Independent Archive
                  <br />
                  Field access programme
                </span>
              </div>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="font-mono text-2xl tabular-nums tracking-tight sm:text-[2rem]">
                  {String(picked + 1).padStart(2, "0")}
                </span>
                <Aperture className="size-6 text-brand-ink sm:size-7" />
              </div>
            </div>
            <div className="grid min-h-0 grid-cols-[0.68fr_1.34fr] items-center gap-2">
              <div className="relative isolate aspect-[0.91] h-full max-h-[6.25rem] max-w-full overflow-hidden sm:max-h-[7.1rem]">
                {member.portrait ? (
                  <img
                    alt=""
                    data-spectral-portrait=""
                    className="size-full object-cover mix-blend-multiply contrast-[1.14] grayscale"
                    height={120}
                    src={member.portrait}
                    width={120}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="grid size-full place-items-center font-serif text-4xl"
                  >
                    {member.name.slice(0, 1)}
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.14] [background:repeating-linear-gradient(0deg,currentColor_0_1px,transparent_1px_3px)]"
                />
              </div>
              <div className="grid min-w-0 content-center gap-1.5 font-mono leading-tight">
                <div>
                  <span className="block text-[0.56rem] uppercase opacity-70">
                    Member
                  </span>
                  <strong
                    className="block truncate font-semibold text-xs sm:text-sm"
                    data-spectral-member=""
                  >
                    {member.name}
                  </strong>
                </div>
                <div className="grid grid-cols-[1.15fr_0.85fr] border-current/20 border-y py-1 text-[0.58rem] sm:text-[0.65rem]">
                  <div className="min-w-0">
                    <span className="block uppercase opacity-70">Practice</span>
                    <div className="truncate">{member.title}</div>
                  </div>
                  <div className="border-current/15 border-l pl-1.5">
                    <span className="block uppercase opacity-70">Edition</span>
                    <div>Field series</div>
                  </div>
                </div>
                <div className="truncate text-[0.62rem]">
                  Access · Archive &amp; field notes
                </div>
              </div>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0 overflow-hidden whitespace-nowrap font-mono text-[0.56rem] uppercase leading-[1.18] tracking-wider sm:text-[0.68rem]">
                <span className="block">
                  {member.number} &lt;&lt; ACCESS &lt;&lt; SERIES
                </span>
                <span aria-hidden="true" className="block truncate opacity-78">
                  {member.id} &lt;&lt; FIELDWORK
                  &lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                </span>
              </div>
              <span
                aria-hidden="true"
                className="grid size-5 shrink-0 place-items-center rounded-full border border-amber-ink/70 bg-[conic-gradient(from_30deg,var(--color-amber-ink),var(--color-amber),var(--color-on-brand),var(--color-amber-ink),var(--color-amber))] text-amber-fg shadow-sm sm:size-6"
              >
                <Orbit className="size-3.5" />
              </span>
            </div>
          </div>
        </motion.div>
        <motion.div
          aria-hidden="true"
          data-spectral-sleeve={covered ? "covered" : "transit"}
          className="dark pointer-events-none absolute -inset-x-1 top-0 z-10 h-full overflow-hidden rounded-[inherit] border-foreground/23 border-t bg-[linear-gradient(161deg,var(--color-smooth-300),var(--color-smooth-200)_21%,var(--color-smooth-100)_91%)] shadow-xl [clip-path:polygon(0_0,39%_0,50%_8%,61%_0,100%_0,100%_100%,0_100%)]"
          style={{ opacity: sleeveOpacity, y: sleeveY }}
        >
          <span className="absolute inset-x-1 top-[12%] border-foreground/14 border-t" />
          <div className="absolute inset-0 grid place-items-center text-foreground/15">
            <Orbit className="size-12" />
          </div>
          <div className="absolute inset-0 opacity-22 [background:repeating-linear-gradient(108deg,currentColor_0_1px,transparent_1px_3px)]" />
        </motion.div>
      </div>
      <fieldset
        className="relative z-20 mx-auto mt-8 flex w-fit max-w-full items-center gap-1 rounded-full border border-border bg-muted p-1 text-foreground"
        aria-label="Members"
      >
        {members.map((entry, i) => (
          <button
            aria-pressed={i === picked}
            className={cn(
              "focus-ring min-h-10 rounded-full px-3 text-xs outline-none hover:bg-primary",
              i === picked &&
                "bg-foreground font-semibold text-background shadow-sm hover:bg-foreground/90",
            )}
            key={entry.id}
            onClick={() => run(i)}
            type="button"
          >
            {entry.name.split(" ")[0]}
          </button>
        ))}
        <button
          className="focus-ring min-h-10 rounded-full px-3 text-muted-foreground text-xs outline-none hover:bg-primary"
          onClick={() => run(picked, true)}
          type="button"
        >
          Replay
        </button>
      </fieldset>
    </section>
  );
}
