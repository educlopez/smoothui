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
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const active = images.findIndex(
    ({ src }) => src === (hover ?? focus ?? chosen),
  );
  const width = Math.min(37, 92 / (1 + 0.79 * Math.max(0, images.length - 1)));
  const stride = width * 0.79;
  const middle = (images.length - 1) / 2;
  const transition = reduced
    ? DURATION_INSTANT
    : { ...SPRING_DEFAULT, duration: 0.36 };

  return (
    <div
      {...props}
      className={cn(
        "relative isolate aspect-[1.93] min-h-44 w-full max-w-3xl",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="perspective-[680px] pointer-events-none absolute inset-0"
      >
        {images.map((image, index) => {
          const slot = index - middle;
          const offset = middle > 0 ? slot / middle : 0;
          const raised = active === index;
          return (
            <motion.div
              animate={{
                rotate: raised ? 0 : offset * 15,
                rotateY: raised || reduced ? 0 : -offset * 8,
                scale: raised ? 1.12 : 1,
                x:
                  active < 0 || raised
                    ? 0
                    : `${Math.sign(index - active) * 7}%`,
                y: `${offset ** 2 * 13 - (raised ? 19 : 0)}%`,
              }}
              className={cn(
                "-translate-1/2 absolute top-1/2 aspect-[.8] rounded-xl border border-border bg-card p-1 shadow-md sm:p-1.5",
                focus === image.src &&
                  "ring-[3px] ring-ring/80 ring-offset-2 ring-offset-background",
              )}
              initial={false}
              key={image.src}
              style={{
                left: `${50 + slot * stride}%`,
                width: `${width}%`,
                zIndex: raised
                  ? images.length + 1
                  : images.length - Math.abs(slot),
              }}
              transition={transition}
            >
              <img
                alt=""
                className="size-full rounded-lg object-cover"
                draggable={false}
                src={image.src}
              />
            </motion.div>
          );
        })}
      </div>
      {images.map((image, index) => (
        <button
          aria-label={image.alt}
          aria-pressed={chosen === image.src}
          className="absolute inset-y-[16%] z-20 min-w-8 -translate-x-1/2 cursor-pointer appearance-none bg-transparent outline-none forced-colors:focus-visible:outline-2"
          key={image.src}
          onBlur={() => setFocus(null)}
          onClick={() => {
            setChosen(chosen === image.src ? null : image.src);
            onSelection?.(index);
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) {
              setFocus(image.src);
            }
          }}
          onPointerEnter={(event) => {
            if (
              event.pointerType === "mouse" &&
              matchMedia("(hover: hover) and (pointer: fine)").matches
            ) {
              setHover(image.src);
            }
          }}
          onPointerLeave={() =>
            setHover((value) => (value === image.src ? null : value))
          }
          style={{
            left: `${50 + (index - middle) * stride}%`,
            width: `${images.length <= 1 ? width : stride}%`,
          }}
          type="button"
        />
      ))}
    </div>
  );
}
