"use client";
import { cn } from "@repo/smoothui-utils";
import { type ComponentPropsWithRef, useState } from "react";

const ticks = Array.from({ length: 31 }, (_, i) => i);
export type StudioDialProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "min" | "max" | "defaultValue" | "value" | "children"
> & {
  min?: number;
  max?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
};
export default function StudioDial({
  min = 0,
  max = 100,
  value,
  defaultValue = (min + max) / 2,
  onChange,
  onValueChange,
  className,
  ...props
}: StudioDialProps) {
  const [local, setLocal] = useState(defaultValue);
  const current = Math.max(min, Math.min(max, value ?? local));
  const fraction = max > min ? (current - min) / (max - min) : 0;
  return (
    <span
      className={cn(
        "relative inline-block max-w-full select-none has-disabled:opacity-50",
        "size-56",
        className,
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0">
        {ticks.map((k) => (
          <span
            key={k}
            className="absolute inset-0 flex justify-center"
            style={{ transform: `rotate(${-135 + k * 9}deg)` }}
          >
            <span
              className={cn(
                "h-2 w-0.5 rounded-full",
                k <= fraction * 30 ? "bg-brand" : "bg-muted-foreground/35",
              )}
            />
          </span>
        ))}
        <span className="absolute inset-5 rounded-full border border-border bg-linear-to-b from-card to-muted shadow-xl" />
        <span
          className="absolute inset-7 rounded-full bg-conic from-muted via-card to-muted shadow-inner"
          style={{ transform: `rotate(${fraction * 270 - 135}deg)` }}
        >
          <span className="absolute top-2 left-1/2 h-6 w-1 -translate-x-1/2 rounded-full bg-brand" />
        </span>
        <span className="absolute inset-0 grid place-items-center font-medium text-3xl text-foreground tabular-nums">
          {current}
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
