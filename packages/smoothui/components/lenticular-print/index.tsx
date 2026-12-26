"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useId, useState } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

type InputProps = Omit<
  ComponentPropsWithRef<"input">,
  "children" | "type" | "min" | "max" | "defaultValue" | "value" | "step"
>;
export type LenticularPrintProps = InputProps & {
  first: string;
  second: string;
  label: string;
  strips?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
};
const percent = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
export default function LenticularPrint({
  first,
  second,
  label,
  strips = 14,
  value,
  defaultValue = 50,
  onValueChange,
  className,
  onChange,
  ...props
}: LenticularPrintProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [internal, setInternal] = useState(defaultValue);
  const current = percent(value ?? internal);
  const count = Number.isFinite(strips)
    ? Math.max(4, Math.min(32, Math.round(strips)))
    : 14;
  const width = 300 / count;
  const segments = Array.from({ length: count }, (_, i) => i * width);
  return (
    <span
      className={cn(
        "relative inline-block aspect-[3/2] w-72 max-w-full overflow-hidden rounded-2xl bg-muted shadow-md has-disabled:opacity-50",
        className,
      )}
    >
      <svg
        className="size-full"
        aria-hidden="true"
        viewBox="0 0 300 200"
        preserveAspectRatio="none"
      >
        <defs>
          <clipPath id={id}>
            {segments.map((left) => (
              <motion.rect
                key={left}
                x={left}
                y={0}
                width={width}
                height={200}
                initial={false}
                style={{ originX: 0 }}
                animate={{ scaleX: current / 100 }}
                transition={reduced ? DURATION_INSTANT : SPRING_DEFAULT}
              />
            ))}
          </clipPath>
        </defs>
        <image
          href={first}
          width={300}
          height={200}
          preserveAspectRatio="xMidYMid slice"
        />
        <image
          href={second}
          width={300}
          height={200}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id})`}
        />
        {segments.map((left) => (
          <path key={left} d={`M${left} 0v200`} className="stroke-card/20" />
        ))}
      </svg>
      <input
        {...props}
        aria-label={label}
        type="range"
        min={0}
        max={100}
        step={1}
        value={current}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          setInternal(next);
          onValueChange?.(next);
          onChange?.(event);
        }}
        className="peer absolute inset-0 m-0 size-full cursor-ew-resize opacity-0 outline-none disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] peer-focus-visible:ring-3 peer-focus-visible:ring-ring peer-focus-visible:ring-inset"
      />
    </span>
  );
}
