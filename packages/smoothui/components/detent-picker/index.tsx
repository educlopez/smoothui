"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type DetentPickerProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange"
> & {
  options: readonly string[];
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
};
export default function DetentPicker({
  options,
  value,
  defaultValue = 0,
  onChange,
  className,
  ...props
}: DetentPickerProps) {
  const reduced = useReducedMotion(),
    [internal, set] = useState(defaultValue);
  const i = Math.max(0, Math.min(options.length - 1, value ?? internal));
  const start = useRef(0),
    last = useRef(0);
  function change(index: number) {
    const next = Math.max(0, Math.min(options.length - 1, index));
    if (next !== i) {
      set(next);
      onChange?.(next);
    }
  }
  return (
    <div
      {...props}
      className={cn(
        "relative h-60 w-56 select-none overflow-hidden rounded-2xl has-focus-visible:ring-2 has-focus-visible:ring-ring",
        className
      )}
    >
      <div className="absolute inset-x-1 top-1/2 h-10 -translate-y-1/2 rounded-xl bg-primary" />
      <div
        aria-hidden="true"
        className="perspective-normal pointer-events-none absolute inset-0"
      >
        {options.map((name, index) => {
          const d = index - i;
          return (
            <motion.div
              key={name}
              initial={false}
              animate={{
                opacity: Math.max(0, 100 - Math.abs(d) * 31) / 100,
                rotateX: -d * 25,
                scale: (1000 - Math.min(3, Math.abs(d)) * 55) / 1000,
                y:
                  Math.round(
                    Math.sin(Math.max(-3, Math.min(3, d)) * 0.436) * 930
                  ) / 10,
              }}
              transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
              className="absolute inset-x-0 top-[calc(50%-20px)] flex h-10 items-center justify-center font-medium text-foreground tracking-tight"
            >
              {name}
            </motion.div>
          );
        })}
      </div>
      <input
        type="range"
        min={0}
        max={Math.max(0, options.length - 1)}
        aria-label={props["aria-label"] ?? "Model"}
        aria-valuetext={options[i]}
        value={i}
        onChange={(e) => change(e.currentTarget.valueAsNumber)}
        className="focus-ring absolute inset-0 size-full cursor-ns-resize touch-none opacity-0 outline-none"
        style={{ writingMode: "vertical-lr" }}
        onWheel={(e) => {
          if (
            document.activeElement === e.currentTarget &&
            e.timeStamp - last.current > 140
          ) {
            change(i + Math.sign(e.deltaY));
            last.current = e.timeStamp;
          }
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          const dy = e.clientY - r.top - r.height / 2;
          start.current = e.clientY + i * 40;
          change(i + Math.round(dy / 40));
        }}
        onPointerMove={(e) => {
          if (
            e.currentTarget.hasPointerCapture(e.pointerId) &&
            Math.abs(start.current - i * 40 - e.clientY) > 16
          ) {
            change(Math.round((start.current - e.clientY) / 40));
          }
        }}
      />
    </div>
  );
}
