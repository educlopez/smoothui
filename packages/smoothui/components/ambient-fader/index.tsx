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
  const amount = Math.max(0, Math.min(100, value ?? level));
  const t = amount / 100;
  const transition = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  return (
    <div
      className={cn(
        "@container relative isolate aspect-[7/5] w-full max-w-[420px] overflow-hidden rounded-3xl bg-muted text-on-brand",
        className
      )}
    >
      <svg
        role="img"
        aria-label={alt}
        className="absolute inset-0 size-full"
        style={{
          filter: `brightness(${0.34 + 0.82 * t}) saturate(${0.7 + 0.4 * t})`,
        }}
      >
        <title>{alt}</title>
        <image
          href={src}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-radial-[60%_50%_at_52%_28%] from-warning/65 to-transparent"
        style={{ opacity: 0.55 * t }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-radial-[85%_65%_at_0%_100%] from-[var(--color-btn-drop)] to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-radial-[68%_54%_at_0%_100%] from-[var(--color-btn-drop)] to-transparent"
      />
      <div className="absolute bottom-[9%] left-[5%] grid gap-1 font-medium text-shadow-sm">
        <span className="text-[clamp(.75rem,3cqi,.875rem)]">{label}</span>
        <output className="text-[11.5cqi] leading-none tracking-tight">
          {Math.round(amount)}%
        </output>
      </div>
      <div className="absolute top-[13.33%] right-[5%] h-[73.34%] w-[15.24%] min-w-10 overflow-hidden rounded-full bg-[var(--color-btn-drop)] ring-1 ring-on-brand/20 backdrop-blur-md has-focus-visible:ring-4 has-focus-visible:ring-ring">
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 origin-bottom bg-on-brand/95"
          initial={false}
          animate={{ scaleY: t }}
          transition={transition}
        />
        <LampCeiling
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] left-1/2 w-[40%] -translate-x-1/2 text-on-brand mix-blend-difference"
        />
        <input
          {...props}
          aria-label={props["aria-label"] ?? label}
          aria-valuetext={`${Math.round(amount)}%`}
          aria-orientation="vertical"
          min={0}
          max={100}
          type="range"
          className="focus-ring absolute inset-0 size-full cursor-ns-resize touch-none appearance-none opacity-0 outline-none [direction:rtl] [writing-mode:vertical-lr] [&::-webkit-slider-thumb]:size-1 [&::-webkit-slider-thumb]:appearance-none"
          value={amount}
          onChange={(e) => {
            set(e.currentTarget.valueAsNumber);
            onChange?.(e);
          }}
        />
      </div>
    </div>
  );
}
