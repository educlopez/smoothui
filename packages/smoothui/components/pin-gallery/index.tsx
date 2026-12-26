"use client";

import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useId, useState } from "react";
import { DURATION_INSTANT } from "../../lib/animation";

export interface PinGalleryItem {
  caption: string;
  id: string;
  src: string;
  style?: "arch" | "oval" | "coin" | "scallop" | "square";
}
export interface PinGalleryProps {
  className?: string;
  items: readonly PinGalleryItem[];
}

const shapes = {
  arch: "rounded-t-full rounded-b-sm bg-amber/50",
  coin: "rounded-full bg-amber/80 ring-1 ring-amber",
  oval: "rounded-full bg-smooth-800",
  scallop: "rounded-full bg-destructive/70",
  square: "rounded-xl bg-green/40",
};
const materials = {
  arch: "bg-[repeating-linear-gradient(86deg,transparent_0_2px,color-mix(in_oklab,var(--foreground)_12%,transparent)_3px,transparent_5px_8px)]",
  coin: "bg-[repeating-conic-gradient(from_20deg_at_50%_50%,transparent_0deg_5deg,color-mix(in_oklab,var(--amber-ink)_16%,transparent)_8deg,transparent_14deg)]",
  oval: "bg-[linear-gradient(125deg,var(--smooth-600),var(--smooth-900)_30%,var(--smooth-1000)_74%)]",
  scallop:
    "bg-[repeating-conic-gradient(from_10deg_at_50%_50%,transparent_0deg_18deg,color-mix(in_oklab,var(--foreground)_12%,transparent)_23deg,transparent_29deg)]",
  square:
    "bg-[radial-gradient(ellipse_at_22%_12%,color-mix(in_oklab,var(--card)_42%,transparent),transparent_73%)]",
};
const profiles = ["arch", "oval", "coin", "scallop", "square"] as const;

function PinFaces({
  grain,
  index,
  item,
  open,
  profile,
}: {
  grain: string;
  index: number;
  item: PinGalleryItem;
  open: boolean;
  profile: keyof typeof shapes;
}) {
  const shape = shapes[profile];
  const reduced = useReducedMotion();
  const angle = useMotionValue(open ? 180 : 0);
  // A translucent front can reveal the photo in WebKit. Switch at the
  // actual edge of the turn, including when a tap reverses the spring.
  const front = useTransform(angle, (y) => (y < 90 ? "visible" : "hidden"));
  const back = useTransform(angle, (y) => (y < 90 ? "hidden" : "visible"));
  return (
    <motion.span
      animate={{
        rotateY: open ? 180 : 0,
        rotateZ: open && !reduced ? (1 - 2 * (index % 2)) * 3 : 0,
      }}
      className="relative block aspect-[.82] w-full origin-top [transform-style:preserve-3d]"
      initial={false}
      style={{ rotateY: angle }}
      transition={
        reduced
          ? DURATION_INSTANT
          : { damping: 16, mass: 0.73, stiffness: 190, type: "spring" }
      }
    >
      <motion.span
        style={{ visibility: front }}
        className={cn(
          "absolute inset-0 isolate block overflow-hidden border border-foreground/25 shadow-md [backface-visibility:hidden]",
          shape,
          materials[profile],
        )}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 opacity-30 mix-blend-multiply"
          style={{ filter: `url(#${grain})` }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-[inherit] bg-linear-to-br from-card/35 via-transparent to-foreground/25 ring-1 ring-card/50 ring-inset"
        />
        {profile === "coin" ? (
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full border border-amber-ink/35 ring-1 ring-card/30"
          />
        ) : null}
      </motion.span>
      <motion.span
        style={{ visibility: back }}
        className={cn(
          "absolute inset-0 overflow-hidden border border-foreground/25 p-0.5 shadow-sm [backface-visibility:hidden]",
          shape,
          "[transform:rotateY(180deg)]",
        )}
      >
        <img
          alt=""
          className="size-full rounded-[inherit] object-cover"
          draggable={false}
          src={item.src}
        />
      </motion.span>
    </motion.span>
  );
}

export default function PinGallery({ className, items }: PinGalleryProps) {
  const [picked, setPicked] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  const reduced = useReducedMotion();
  const grain = useId();
  const active = hovered ?? picked;
  return (
    <div
      className={cn(
        "relative flex min-h-52 w-full items-start justify-center gap-[clamp(.65rem,3vw,2rem)] px-4 pt-12",
        className,
      )}
      data-pin-gallery=""
    >
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <filter id={grain}>
            <feTurbulence
              baseFrequency=".7"
              numOctaves="3"
              seed="12"
              type="fractalNoise"
            />
          </filter>
        </defs>
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-12 h-px bg-foreground/30"
      />
      {items.map((item, index) => {
        const open = active === item.id;
        const profile =
          item.style ?? profiles[index % profiles.length] ?? "arch";
        return (
          <motion.button
            aria-label={item.caption}
            aria-pressed={open}
            className="focus-ring relative flex min-h-24 w-[clamp(2.4rem,12vw,5.25rem)] shrink-0 origin-top flex-col items-center rounded-md outline-none [perspective:500px]"
            data-pin={item.id}
            key={item.id}
            onBlur={() => setHovered(undefined)}
            onFocus={() => setHovered(item.id)}
            onClick={() =>
              setPicked((value) => (value === item.id ? undefined : item.id))
            }
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                setHovered(item.id);
              }
            }}
            onPointerLeave={() => setHovered(undefined)}
            type="button"
          >
            <span aria-hidden="true" className="h-5 w-px bg-foreground/35" />
            <span
              aria-hidden="true"
              className="absolute top-[18px] z-10 size-1.5 rounded-full border border-card bg-muted-foreground"
            />
            <PinFaces
              grain={grain}
              index={index}
              item={item}
              open={open}
              profile={profile}
            />
            <motion.span
              aria-hidden="true"
              animate={{ opacity: open ? 1 : 0, y: open || reduced ? 0 : -3 }}
              className="pointer-events-none absolute top-full mt-1 w-24 text-center text-muted-foreground text-xs"
              initial={false}
              transition={reduced ? DURATION_INSTANT : { duration: 0.18 }}
            >
              {item.caption}
            </motion.span>
          </motion.button>
        );
      })}
    </div>
  );
}
