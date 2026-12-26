"use client";
import { cn } from "@repo/smoothui-utils";
import { type ComponentPropsWithRef, useState } from "react";

const ticks = Array.from({ length: 31 }, (_, i) => i);
export type MixingRailProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "min" | "max" | "defaultValue" | "value" | "children"
> & {
  min?: number;
  max?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
};
export default function MixingRail({
  min = 0,
  max = 100,
  value,
  defaultValue = (min + max) / 2,
  onChange,
  onValueChange,
  className,
  ...props
}: MixingRailProps) {
  const [local, setLocal] = useState(defaultValue);
  const current = Math.max(min, Math.min(max, value ?? local));
  const fraction = max > min ? (current - min) / (max - min) : 0;
  return (
    <span
      className={cn(
        "relative inline-block max-w-full select-none has-disabled:opacity-50",
        "h-24 w-72 max-w-full",
        className,
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute inset-0 rounded-2xl border border-border bg-linear-to-b from-card to-muted shadow-md" />
        <span className="absolute inset-x-6 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/85 shadow-inner">
          <span
            className="block size-full origin-left bg-success"
            style={{ transform: `scaleX(${fraction})` }}
          />
        </span>
        <span className="absolute inset-x-6 top-4 flex justify-between">
          {ticks.map((k) => (
            <span
              key={k}
              className={cn("w-px bg-foreground/40", k % 5 ? "h-1" : "h-2")}
            />
          ))}
        </span>
        <span className="absolute inset-x-6 top-1/2">
          <span
            className="-translate-1/2 absolute grid h-16 w-11 place-items-center rounded-lg border border-border bg-linear-to-r from-muted via-card to-muted shadow-lg"
            style={{ left: `${fraction * 100}%` }}
          >
            <span className="h-11 w-1 rounded-full bg-brand" />
          </span>
        </span>
      </span>
      <input
        {...props}
        type="range"
        min={min}
        max={max}
        value={current}
        className="focus-ring absolute inset-0 size-full cursor-ew-resize appearance-none rounded-xl bg-transparent outline-none disabled:cursor-not-allowed [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0"
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          setLocal(next);
          onValueChange?.(next);
          onChange?.(event);
        }}
      />
    </span>
  );
}
