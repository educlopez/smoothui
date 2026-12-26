"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

export interface ScanBeamProps {
  className?: string;
  /** Normalized vertical position, from the top (0) to the bottom (1). */
  position?: MotionValue<number> | number;
  tone?: "red" | "brand";
  trail?: "above" | "below";
  visible?: boolean;
}

const toPercent = (value: number) =>
  `${Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100}%`;

const EDGE_MASK =
  "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]";

function RedOptics({ trail }: { trail: NonNullable<ScanBeamProps["trail"]> }) {
  return (
    <span
      className={cn(
        "absolute inset-x-0 top-0 h-[min(96px,100%)]",
        EDGE_MASK,
        trail === "above" && "origin-top -scale-y-100",
      )}
      data-scan-optics="red"
    >
      <span className="absolute inset-0 bg-[linear-gradient(in_srgb,color-mix(in_srgb,var(--color-scan-glow)_78%,transparent),color-mix(in_srgb,var(--color-scan-mid)_42%,transparent)_20%,color-mix(in_srgb,var(--color-scan-tail)_16%,transparent)_52%,transparent_82%)] [mask-image:linear-gradient(black_28%,transparent_88%)]" />
      <span className="absolute inset-x-0 top-0 h-4 -translate-y-1/2 bg-[linear-gradient(transparent,color-mix(in_srgb,var(--color-scan-core)_55%,transparent),transparent)] blur-[5px]" />
      <span className="absolute inset-x-0 top-0 h-2 -translate-y-1/2 bg-[linear-gradient(transparent,var(--color-scan-core),transparent)] blur-[1.5px]" />
      <span className="absolute inset-x-0 top-px h-1 bg-[linear-gradient(var(--color-on-brand),transparent)] opacity-75 blur-[2px]" />
      <span className="absolute inset-x-0 top-px h-px bg-on-brand/90" />
      <span className="absolute inset-x-0 top-0 h-0.5 -translate-y-1/2 bg-[var(--color-scan-core)] shadow-[0_0_3px_var(--color-scan-core),0_0_10px_var(--color-scan-glow)]" />
    </span>
  );
}

/** Optical layer only. Its parent controls the scan position and visibility. */
export function ScanBeam({
  className,
  position = 0.5,
  tone = "red",
  trail = "below",
  visible = true,
}: ScanBeamProps) {
  const reduced = useHydrationSafeReducedMotion();
  const fallback = useMotionValue(0);
  const positionType = typeof position === "number";
  const progress = useTransform(positionType ? fallback : position, toPercent);
  const color =
    tone === "brand" ? "var(--color-brand)" : "var(--color-destructive-top)";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        tone === "red"
          ? "[mask-image:linear-gradient(black_calc(100%-24px),transparent)]"
          : EDGE_MASK,
        !reduced && "transition-opacity duration-200 ease-out",
        className,
      )}
      data-scan-beam=""
      data-visible={visible}
      style={{ opacity: visible ? 1 : 0 }}
    >
      <motion.span
        className={cn(
          "absolute inset-0",
          !reduced && "transition-transform duration-75 ease-out",
        )}
        data-scan-plane=""
        style={{ color, y: positionType ? toPercent(position) : progress }}
      >
        {tone === "red" ? (
          <RedOptics trail={trail} />
        ) : (
          <>
            <span
              className={cn(
                "absolute inset-x-0 h-[min(5.5rem,80%)]",
                trail === "above"
                  ? "bottom-full bg-[linear-gradient(to_top,currentColor,transparent_84%)] opacity-55"
                  : "top-0 bg-[linear-gradient(to_bottom,currentColor,transparent_84%)] opacity-65",
              )}
            />
            <span className="absolute inset-x-0 -top-2 h-4 bg-current opacity-65 blur-[6px]" />
            <span className="absolute inset-x-0 -top-0.5 h-1 bg-current blur-[1.5px]" />
            <span className="absolute inset-x-0 top-0 h-[2px] bg-current shadow-[0_0_6px_currentColor]" />
            <span className="absolute inset-x-0 top-px h-px bg-on-brand opacity-90" />
          </>
        )}
      </motion.span>
    </span>
  );
}
