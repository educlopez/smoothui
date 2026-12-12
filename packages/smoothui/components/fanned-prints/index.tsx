"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export type FannedPrintsProps = ComponentPropsWithRef<"div"> & {
  images: readonly { src: string; alt: string }[];
  onSelection?: (index: number) => void;
};
export default function FannedPrints({
  images,
  onSelection,
  className,
  ...props
}: FannedPrintsProps) {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const active = hover ?? focus ?? chosen;
  const width = 82 / (1 + 0.76 * Math.max(0, images.length - 1));
  return (
    <div
      {...props}
      className={cn(
        "relative flex aspect-[1.93] w-full max-w-3xl items-center justify-center",
        className
      )}
    >
      {images.map((image, i) => {
        const slot = i - (images.length - 1) / 2;
        const offset = slot / Math.max(1, (images.length - 1) / 2);
        const raised = i === active;
        const shift = active === null ? 0 : Math.sign(i - active) * 14;
        const transition = reduced
          ? DURATION_INSTANT
          : { ...SPRING_DEFAULT, duration: 0.36 };
        return (
          <motion.button
            key={image.src}
            type="button"
            aria-label={image.alt}
            aria-pressed={chosen === i}
            className="focus-ring absolute aspect-[.8] overflow-hidden rounded-xl outline-none"
            style={{
              width: `${Math.min(24, width)}%`,
              zIndex: raised ? images.length + 1 : images.length - i,
            }}
            initial={false}
            animate={{
              rotate: raised ? 0 : offset * 15,
              scale: raised ? 1.09 : 1,
              x: `${slot * 76 + shift}%`,
              y: `${offset ** 2 * 15 - (raised ? 18 : 4)}%`,
            }}
            transition={transition}
            onPointerEnter={() => {
              if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
                setHover(i);
              }
            }}
            onPointerLeave={() => setHover(null)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) {
                setFocus(i);
              }
            }}
            onBlur={() => setFocus(null)}
            onClick={() => {
              setChosen(chosen === i ? null : i);
              onSelection?.(i);
            }}
          >
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full"
            >
              <image
                href={image.src}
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
