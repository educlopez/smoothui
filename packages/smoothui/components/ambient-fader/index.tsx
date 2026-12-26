"use client";
import { cn } from "@repo/smoothui-utils";
import { LampCeiling } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export type AmbientFaderProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "min" | "max" | "defaultValue" | "value" | "orient"
> & {
  src: string;
  alt: string;
  label?: string;
  defaultValue?: number;
  value?: number;
};
export default function AmbientFader({
  src,
  alt,
  label = "Ceiling lights",
  className,
  defaultValue = 80,
  value,
  onChange,
  ...props
}: AmbientFaderProps) {
  const reduced = useReducedMotion();
  const [level, set] = useState(defaultValue);
  const raw = value ?? level;
  const amount = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
  const t = amount / 100;
  const display = `${Math.round(amount)}%`;
  const transition = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  return (
    <figure
      className={cn(
        "w-full max-w-[420px] overflow-hidden rounded-3xl border border-border bg-card text-foreground",
        className,
      )}
    >
      <div className="relative isolate aspect-[16/10] overflow-hidden bg-muted">
        <svg
          role="img"
          aria-label={alt}
          className="absolute inset-0 size-full"
          style={{ filter: `brightness(${0.22 + 0.88 * t})` }}
        >
          <image
            href={src}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
          />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-[ellipse_at_50%_62%] from-warning/30 to-transparent mix-blend-screen"
          style={{ opacity: t ** 2 }}
        />
      </div>
      <figcaption className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 font-medium text-sm">
            <LampCeiling
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            {label}
          </span>
          <output className="text-muted-foreground text-xs tabular-nums">
            {display}
          </output>
        </div>
        <div className="focus-ring-within relative grid h-10 items-center rounded-md has-disabled:opacity-50">
          <div
            aria-hidden="true"
            className="pointer-events-none relative mx-1.5 h-2.5 overflow-hidden bg-muted [mask-image:repeating-linear-gradient(to_right,black_0%,black_2.1%,transparent_2.1%,transparent_3.3333%)]"
          >
            <motion.span
              className="absolute inset-0 origin-left bg-linear-to-r from-warning to-brand"
              initial={false}
              animate={{ scaleX: t }}
              transition={transition}
            />
          </div>
          <input
            {...props}
            aria-label={props["aria-label"] ?? label}
            aria-valuetext={display}
            min={0}
            max={100}
            type="range"
            className="focus-ring absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0 outline-none disabled:cursor-not-allowed [&::-moz-range-thumb]:size-3 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none"
            value={amount}
            onChange={(e) => {
              set(e.currentTarget.valueAsNumber);
              onChange?.(e);
            }}
          />
        </div>
      </figcaption>
    </figure>
  );
}
