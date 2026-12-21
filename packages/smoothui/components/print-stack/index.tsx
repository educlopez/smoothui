"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export type PrintStackProps = ComponentPropsWithRef<"div"> & {
  images: readonly { src: string; alt: string }[];
  onSelection?: (index: number) => void;
};
const angles = [-10, 9, -4, 12];
export default function PrintStack({
  images,
  onSelection,
  className,
  ...props
}: PrintStackProps) {
  const reduced = useReducedMotion();
  const [open, expand] = useState(false);
  const [front, set] = useState(3);
  const prints = images.slice(0, 4);
  if (!prints.length) {
    return null;
  }
  const selected = Math.min(front, prints.length - 1);
  return (
    <div
      {...props}
      className={cn(
        "relative flex aspect-[1.42] w-full max-w-[500px] items-center justify-center",
        className,
      )}
    >
      {prints.map((photo, i) => {
        const active = i === selected;
        const dx = i % 2 === 0 ? "-49%" : "49%";
        const dy = i < 2 ? "-45%" : "45%";
        const rank = (i - selected + prints.length) % prints.length;
        return (
          <motion.button
            type="button"
            aria-expanded={open}
            aria-label={open ? `Choose ${photo.alt}` : "Expand image stack"}
            key={photo.src}
            className="focus-ring absolute aspect-[1.5] w-[36%] overflow-hidden rounded-xl border-2 border-card shadow-md outline-none focus-visible:z-10!"
            style={{ zIndex: active ? 4 : rank }}
            initial={false}
            inert={!(open || active)}
            animate={{
              rotate: open ? angles[i] : angles[active ? 3 : rank - 1] * 0.6,
              scale: open || active ? 1 : 0.93 + rank * 0.016,
              x: open ? dx : "0%",
              y: open ? dy : `${(active ? 4 : rank) * 13 - 32}%`,
            }}
            transition={
              reduced ? DURATION_INSTANT : { ...SPRING_DEFAULT, duration: 0.36 }
            }
            onClick={() => {
              if (open) {
                set(i);
                onSelection?.(i);
              }
              expand(!open);
            }}
          >
            <svg aria-hidden="true" className="size-full">
              <image
                href={photo.src}
                width="100%"
                height="100%"
                preserveAspectRatio="xMidYMid slice"
              />
            </svg>
          </motion.button>
        );
      })}
    </div>
  );
}
