"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import { releaseDust } from "./dust";

export type DustAwayProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  src: string;
  alt: string;
  /** Set to true to disperse the image; set it back to false to restore it. */
  active?: boolean;
  onComplete?: () => void;
};

const reducedPreference = "(prefers-reduced-motion: reduce)";
const fallback = { duration: 0.3, ease: EASE_OUT };

export default function DustAway({
  src,
  alt,
  active = false,
  onComplete,
  className,
  ...props
}: DustAwayProps) {
  const [phase, setPhase] = useState<"photo" | "dust" | "fade" | "gone">(
    "photo",
  );
  const photo = useRef<HTMLImageElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const notify = useRef(onComplete);
  const reduced = useReducedMotion();

  useEffect(() => {
    notify.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active) {
      setPhase("photo");
      return;
    }
    const finish = () => {
      setPhase("gone");
      notify.current?.();
    };
    if (reduced || window.matchMedia(reducedPreference).matches) {
      finish();
      return;
    }
    const image = photo.current;
    const canvas = surface.current;
    if (image && canvas) {
      const cancel = releaseDust(canvas, image, finish);
      if (cancel) {
        setPhase("dust");
        return cancel;
      }
    }
    setPhase("fade");
    const timeout = window.setTimeout(finish, 300);
    return () => window.clearTimeout(timeout);
  }, [active, reduced]);

  const showing = !active || phase === "photo" || phase === "fade";

  return (
    <div
      {...props}
      className={cn("relative isolate aspect-[4/5] w-full", className)}
      data-dust-state={active ? phase : "photo"}
    >
      <motion.img
        alt={showing ? alt : ""}
        animate={{ opacity: showing && !(active && phase === "fade") ? 1 : 0 }}
        className="absolute inset-0 size-full select-none rounded-[inherit] object-cover"
        draggable={false}
        initial={false}
        ref={photo}
        src={src}
        transition={active && phase === "fade" ? fallback : DURATION_INSTANT}
      />
      <canvas
        className="pointer-events-none absolute -inset-1/4 size-[150%]"
        data-dust-field=""
        inert
        ref={surface}
      />
    </div>
  );
}
