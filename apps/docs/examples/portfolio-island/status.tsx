"use client";

import {
  PALETTES,
  type Palette,
} from "@repo/smoothui/components/dynamic-island/press-glow";
import { Moon, PawPrint } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { DEMO_CAST } from "../shared/demo-cast";
import type { StatusId } from "./island-status";
import { EASE_OUT, LABEL } from "./styles";
import { Tile } from "./tile";

interface Copy {
  en: string;
  es: string;
}

/**
 * How a status's picture is shown:
 * - app: the macOS icon itself, with an agent typing back in a bubble;
 * - photo: a real photo, drifting slowly;
 * - walk: the dog's photo, with paw prints stepping across it;
 * - poster: a film poster with the flicker of a screen on it;
 * - night: no picture, the plain tile with the moon and z's.
 */
type Look = "app" | "night" | "photo" | "poster" | "walk";

interface Line extends Copy {
  /** A picture the site already uses: an app icon, a photo or a poster. */
  image?: string;
  look: Look;
}

/**
 * What each status says and shows. Lines rotate every few seconds with their
 * picture; the detail stays. Portraits and animals come from the shared demo cast.
 */
const STATUS: Record<StatusId, { detail: Copy; lines: readonly Line[] }> = {
  dog: {
    detail: { en: "Back in a bit", es: "Vuelvo en un rato" },
    lines: [
      {
        en: "Walking the dog",
        es: "Sacando al perro",
        image: DEMO_CAST.maple.src,
        look: "walk",
      },
    ],
  },
  sleep: {
    detail: { en: "Back at 7:00", es: "Vuelvo a las 7:00" },
    lines: [
      {
        en: "Asleep",
        es: "Durmiendo",
        look: "night",
      },
    ],
  },
  weekend: {
    detail: { en: "Back on Monday", es: "Vuelvo el lunes" },
    lines: [
      {
        en: "Watching films",
        es: "Viendo pelis",
        image: "/examples/dynamic-island/interstellar.webp",
        look: "poster",
      },
      {
        en: "Enjoying life",
        es: "Disfrutando la vida",
        image: DEMO_CAST.maya.src,
        look: "photo",
      },
      {
        en: "Rewatching a classic",
        es: "Repitiendo un clásico",
        image: "/examples/dynamic-island/lotr.webp",
        look: "poster",
      },
    ],
  },
  work: {
    detail: { en: "Until 17:00", es: "Hasta las 17:00" },
    lines: [
      {
        en: "Whispering to agents",
        es: "Susurrando a agents",
        image: "/brand/agents/claude.png",
        look: "app",
      },
      {
        en: "Designing interfaces",
        es: "Diseñando interfaces",
        image: "/examples/dynamic-island/figma.png",
        look: "app",
      },
      {
        en: "Reviewing diffs",
        es: "Revisando diffs",
        image: "/examples/dynamic-island/rex.png",
        look: "app",
      },
      {
        en: "Moving tickets",
        es: "Moviendo tickets",
        image: "/examples/dynamic-island/linear.png",
        look: "app",
      },
      {
        en: "On a call",
        es: "En una call",
        image: "/examples/dynamic-island/granola.png",
        look: "app",
      },
    ],
  },
};

/** The shader light that plays when a status opens or closes. */
export const STATUS_GLOW: Record<StatusId, Palette> = {
  dog: PALETTES.day,
  sleep: PALETTES.night,
  weekend: PALETTES.warm,
  work: PALETTES.warm,
};

/**
 * Where the open/close light starts: on the picture at the left, so it reads
 * as the picture blooming into the card and folding back into the pill.
 */
export const GLOW_ORIGIN = { x: 26, y: 26 } as const;

const ROTATE_MS = 5000;

/** The line showing now. Read off the wall clock, so pill and view agree. */
function useLine(id: StatusId) {
  const locale: string = "en";
  const { lines } = STATUS[id];
  // Read the clock after mount: the server render must not depend on it.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const read = () => setTick(Math.floor(Date.now() / ROTATE_MS));
    read();
    if (lines.length < 2) {
      return;
    }
    const timer = setInterval(read, 1000);
    return () => clearInterval(timer);
  }, [lines.length]);
  const line = lines[tick % lines.length] ?? lines[0];
  return { ...line, text: locale === "en" ? line.en : line.es };
}

/** A line swapping for the next one: out of focus up, in from below. */
export function Rotating({
  className,
  text,
}: {
  className: string;
  text: string;
}) {
  const reduce = useReducedMotion();
  return (
    <span className="relative block overflow-hidden">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
          className={cn("block whitespace-nowrap", className)}
          exit={
            reduce
              ? { opacity: 0 }
              : { filter: "blur(4px)", opacity: 0, y: -10 }
          }
          initial={
            reduce ? { opacity: 0 } : { filter: "blur(4px)", opacity: 0, y: 10 }
          }
          key={text}
          transition={
            reduce ? { duration: 0 } : { duration: 0.35, ease: EASE_OUT }
          }
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const ZZZ = [
  { delay: "0s", id: "a", size: "text-[7px]" },
  { delay: "-0.9s", id: "b", size: "text-[9px]" },
  { delay: "-1.8s", id: "c", size: "text-[11px]" },
] as const;
const PAWS = [
  { delay: "0s", pos: "bottom-1 left-1" },
  { delay: "0.5s", pos: "bottom-3 left-4" },
  { delay: "1s", pos: "bottom-1.5 left-7" },
] as const;

/** What moves over each picture. CSS keyframes (`island-*`, globals.css). */
function Overlay({ big, look }: { big: boolean; look: Look }) {
  if (look === "app") {
    // An agent typing back, in a bubble of the island's own surface.
    return big ? (
      <span className="overlay-surface absolute -right-1 -bottom-1 flex items-center gap-[2px] rounded-full border px-1 py-[3px]">
        {["0s", "0.15s", "0.3s"].map((delay) => (
          <span
            className="size-[3px] rounded-full bg-brand motion-safe:animate-[island-dots_1.2s_ease-in-out_infinite]"
            key={delay}
            style={{ animationDelay: delay }}
          />
        ))}
      </span>
    ) : null;
  }
  if (look === "photo") {
    return null;
  }
  if (look === "walk") {
    return big
      ? PAWS.map(({ delay, pos }) => (
          <PawPrint
            className={cn(
              "absolute size-2.5 -rotate-12 text-white opacity-0 drop-shadow-[0_1px_1px_rgb(0_0_0/0.5)] motion-safe:animate-[island-paw_1.5s_ease-in-out_infinite]",
              pos,
            )}
            key={delay}
            style={{ animationDelay: delay }}
          />
        ))
      : null;
  }
  if (look === "poster") {
    // The light of a screen playing on it.
    return (
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgb(255_255_255/0.3),transparent_70%)] mix-blend-overlay motion-safe:animate-[island-flicker_3s_steps(1)_infinite]" />
    );
  }
  // Night: the moon rocking over the photo, z's drifting off it.
  return (
    <span className="absolute inset-0 grid place-items-center">
      <span className="relative grid place-items-center motion-safe:animate-[island-rock_4s_ease-in-out_infinite]">
        <Moon
          className={cn(
            "fill-brand-ink text-brand-ink drop-shadow-[0_0_6px_rgb(0_0_0/0.4)]",
            big ? "size-4" : "size-2.5",
          )}
        />
        {big
          ? ZZZ.map(({ delay, id, size }) => (
              <span
                className={cn(
                  "absolute -top-1 left-[80%] font-mono font-semibold text-white opacity-0 motion-safe:animate-[island-z_2.7s_ease-out_infinite]",
                  size,
                )}
                key={id}
                style={{ animationDelay: delay }}
              >
                z
              </span>
            ))
          : null}
      </span>
    </span>
  );
}

/**
 * The status's picture, crossfading with a blur when the line changes. Photos
 * and posters sit in the site's image frame (`image-outline`, small radius)
 * and drift slowly; app icons keep their own macOS shape.
 */
function Picture({
  big,
  image,
  look,
}: {
  big: boolean;
  image?: string;
  look: Look;
}) {
  const reduce = useReducedMotion();
  if (!image) {
    // No picture (the night): the plain tile in the card, the moon alone in
    // the pill.
    return big ? (
      <Tile className="size-11">
        <span className="relative size-11">
          <Overlay big look={look} />
        </span>
      </Tile>
    ) : (
      <span aria-hidden="true" className="relative grid size-5 shrink-0">
        <Overlay big={false} look={look} />
      </span>
    );
  }
  const framed = look !== "app";
  return (
    <span
      aria-hidden="true"
      className={cn("relative grid shrink-0", big ? "size-11" : "size-5")}
    >
      <span
        className={cn(
          "relative size-full",
          framed && "image-outline overflow-hidden rounded-xs",
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
            className="absolute inset-0"
            exit={
              reduce
                ? { opacity: 0 }
                : { filter: "blur(4px)", opacity: 0, scale: 0.92 }
            }
            initial={
              reduce
                ? { opacity: 0 }
                : { filter: "blur(4px)", opacity: 0, scale: 0.92 }
            }
            key={image}
            transition={
              reduce ? { duration: 0 } : { duration: 0.4, ease: EASE_OUT }
            }
          >
            <Image
              alt=""
              className={cn(
                "size-full object-cover",
                framed &&
                  "motion-safe:animate-[island-drift_14s_ease-in-out_infinite_alternate]",
                look === "app" && "drop-shadow-[0_2px_3px_rgb(0_0_0/0.35)]",
              )}
              height={88}
              src={image}
              width={88}
            />
          </motion.span>
        </AnimatePresence>
        {framed ? <Overlay big={big} look={look} /> : null}
      </span>
      {framed ? null : <Overlay big={big} look={look} />}
    </span>
  );
}

/** The same status artwork and rotating text in the resting pill. */
export function StatusPillContent({ id }: { id: StatusId }) {
  const line = useLine(id);
  return (
    <span className="flex items-center gap-2 py-1 pr-3 pl-1">
      <Picture big={false} image={line.image} look={line.look} />
      <Rotating className="text-foreground/90 text-xs" text={line.text} />
    </span>
  );
}

/** The open status: the picture, my time in Madrid, the line and when I am back. */
export function StatusView({ id, time }: { id: StatusId; time: string }) {
  const locale: string = "en";
  const line = useLine(id);
  const { detail } = STATUS[id];
  return (
    <div className="flex items-center gap-3 py-1 pr-3 pl-1">
      <Picture big image={line.image} look={line.look} />
      <span className="flex flex-col">
        <span className={LABEL}>Madrid · {time}</span>
        <Rotating
          className="font-medium text-sm leading-tight"
          text={line.text}
        />
        <span className="text-muted-foreground text-xs leading-tight">
          {locale === "en" ? detail.en : detail.es}
        </span>
      </span>
    </div>
  );
}
