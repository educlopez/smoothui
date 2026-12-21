"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import ElementFlow from "../element-flow";

export type TidalGaugeProps = Omit<
  ComponentPropsWithRef<"span">,
  "children"
> & { value: number; label: string; active?: boolean };
const ticks = Array.from({ length: 60 }, (_, n) => n * 6);
export default function TidalGauge({
  value,
  label,
  active = true,
  className,
  ...props
}: TidalGaugeProps) {
  const level = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <span
      {...props}
      role="progressbar"
      aria-label={label}
      aria-valuenow={level}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "relative isolate inline-block size-48 overflow-hidden rounded-full bg-card text-info shadow-sm ring-1 ring-border",
        className,
      )}
    >
      <span className="absolute inset-[6%] overflow-hidden rounded-full ring-1 ring-info/20">
        <span className="absolute inset-0 bg-radial-[at_52%_75%] from-info to-smooth-600 brightness-[.18]" />
        <ElementFlow active={active} value={level} />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_35%_18%,var(--color-on-brand),transparent_19%),radial-gradient(circle_at_50%_45%,transparent_61%,currentColor_95%)] opacity-15"
        />
        <span
          aria-hidden="true"
          className="absolute inset-[3%] rotate-[-28deg] rounded-full border-on-brand/70 border-t-2"
        />
      </span>
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 size-full text-foreground"
        aria-hidden="true"
      >
        {ticks.map((angle) => (
          <path
            key={angle}
            d={angle % 30 === 0 ? "M60 2v4" : "M60 3v2"}
            transform={`rotate(${angle} 60 60)`}
            stroke="currentColor"
            strokeWidth=".8"
            opacity={angle % 30 === 0 ? 0.65 : 0.24}
          />
        ))}
      </svg>
    </span>
  );
}
