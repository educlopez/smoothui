"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { EASE_IN_OUT } from "../../lib/animation";

export interface AnatomyPart {
  content: ReactNode;
  id: string;
  label: string;
}
export interface AnatomyDeckProps {
  className?: string;
  parts: readonly AnatomyPart[];
}

function Sheet({
  part,
  index,
  count,
  progress,
}: {
  part: AnatomyPart;
  index: number;
  count: number;
  progress: ReturnType<typeof useMotionValue<number>>;
}) {
  const offset = index - (count - 1) / 2;
  const y = useTransform(progress, (value) => offset * (value * 43 + 3));
  const transform = useTransform(
    progress,
    (value) => `rotateX(${12 + value * 28}deg) rotateZ(${-2 - value * 13}deg)`,
  );
  const opacity = useTransform(progress, [0, 0.28, 0.7], [0, 0, 1]);
  return (
    <motion.div
      data-anatomy-layer={part.id}
      className="absolute inset-0"
      style={{ y, zIndex: index + 1 }}
    >
      <div className="absolute top-1/2 right-[calc(100%-5px)] hidden -translate-y-1/2 items-center gap-1 md:flex">
        <motion.span
          style={{ opacity }}
          className="whitespace-nowrap text-muted-foreground text-xs"
        >
          {part.label}
        </motion.span>
        <motion.span
          aria-hidden="true"
          style={{ opacity }}
          className="block h-px w-9 bg-foreground/40"
        />
      </div>
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-xl border border-input bg-card p-3 text-foreground shadow-sm"
        style={{ transform }}
      >
        {part.content}
      </motion.div>
    </motion.div>
  );
}
export default function AnatomyDeck({ parts, className }: AnatomyDeckProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const progress = useMotionValue(0);
  const task = useRef<ReturnType<typeof animate> | null>(null);
  useEffect(() => () => task.current?.stop(), []);
  return (
    <figure
      className={cn(
        "relative grid min-h-[20rem] w-full max-w-[29rem] place-items-center overflow-hidden px-3 pb-12",
        className,
      )}
    >
      <div className="relative h-24 w-48 [perspective:690px]">
        {parts.slice(0, 4).map((part, index) => (
          <Sheet
            part={part}
            index={index}
            count={Math.min(parts.length, 4)}
            progress={progress}
            key={part.id}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-4 flex justify-center">
        <button
          type="button"
          className="focus-ring state-transition min-h-9 rounded-full border border-input bg-card px-3 text-xs outline-none hover:bg-muted"
          aria-expanded={open}
          onClick={() => {
            task.current?.stop();
            setOpen(!open);
            if (reduced) {
              progress.set(open ? 0 : 1);
            } else {
              task.current = animate(progress, open ? 0 : 1, {
                duration: 0.39,
                ease: EASE_IN_OUT,
              });
            }
          }}
        >
          {open ? "Assemble" : "Explode"}
        </button>
      </div>
    </figure>
  );
}
