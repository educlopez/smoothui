"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type KineticEchoProps = Omit<
  ComponentPropsWithRef<"span">,
  "children"
> & { children: string };
export default function KineticEcho({
  children,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: KineticEchoProps) {
  const reduced = useReducedMotion();

  const [shift, set] = useState(0.36);
  return (
    <span
      {...props}
      className={cn(
        "relative block aspect-[2] w-full max-w-2xl overflow-hidden rounded-2xl bg-linear-to-br from-foreground to-foreground text-background",
        className,
      )}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (
          reduced ||
          !(e.buttons || matchMedia("(hover:hover) and (pointer:fine)").matches)
        ) {
          return;
        }
        const b = e.currentTarget.getBoundingClientRect();
        set(((e.clientX - b.left) / b.width) * 2 - 1);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        set(0.36);
      }}
    >
      <span className="sr-only">{children}</span>
      <svg viewBox="0 0 600 300" aria-hidden="true" className="size-full">
        {Array.from({ length: 7 }, (_, i) => {
          const k = i - 3;
          return (
            <motion.g
              key={k}
              animate={{ skewX: k * shift * 3, x: k * shift * 21, y: k * 38 }}
              initial={false}
              transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
            >
              <text
                x="300"
                y="165"
                textAnchor="middle"
                fill="currentColor"
                fillOpacity={1 - Math.abs(k) * 0.22}
                fontSize="52"
                fontWeight="650"
                letterSpacing="-3"
              >
                {children}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </span>
  );
}
