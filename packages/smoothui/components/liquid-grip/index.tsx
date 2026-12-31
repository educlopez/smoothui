"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useId, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export type LiquidGripProps = ComponentPropsWithRef<"textarea"> & {
  label: string;
  hint?: string;
  initialHeight?: number;
  minHeight?: number;
  maxHeight?: number;
};

const dots = [
  { x: 11, y: 29 },
  { x: 29, y: 11 },
  { x: 29, y: 29 },
];

export default function LiquidGrip({
  label,
  hint,
  initialHeight = 99,
  minHeight = 76,
  maxHeight = 272,
  className,
  id,
  ...props
}: LiquidGripProps) {
  const identity = useId();
  const gripFilter = identity.replace(/:/g, "");
  const field = id ?? identity;
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(initialHeight);
  const [held, setHeld] = useState(false);
  const [tug, setTug] = useState(0);
  const drag = useRef<{ start: number; height: number; id: number } | null>(
    null,
  );
  const bound = (value: number) =>
    Math.min(maxHeight, Math.max(minHeight, value));
  const stop = (revert: boolean) => {
    if (revert && drag.current) {
      setHeight(drag.current.height);
    }
    drag.current = null;
    setHeld(false);
    setTug(0);
  };

  return (
    <div className={cn("w-full max-w-sm", className)} data-liquid-grip="">
      <label
        className="mb-1.5 block font-medium text-foreground text-sm"
        htmlFor={field}
      >
        {label}
      </label>
      <div className="relative" data-grip-surface="">
        <textarea
          {...props}
          aria-describedby={
            cn(hint && `${field}-hint`, props["aria-describedby"]) || undefined
          }
          className="state-transition focus-ring block w-full resize-none rounded-md border border-input bg-card px-3 pt-2 pr-9 pb-6 text-base text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-transparent disabled:cursor-not-allowed disabled:border-foreground/20 disabled:bg-muted disabled:text-muted-foreground disabled:placeholder:text-muted-foreground/70 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:pointer-fine:text-sm dark:aria-invalid:ring-destructive/40"
          id={field}
          style={{ ...props.style, height }}
        />
        <button
          aria-controls={field}
          aria-label={`Resize ${label}`}
          data-sui-sound-gesture="slide"
          className="focus-ring state-transition absolute right-0 bottom-0 grid size-11 cursor-ns-resize touch-none place-items-center rounded-br-md text-muted-foreground outline-none enabled:active:text-foreground enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          disabled={props.disabled}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              stop(true);
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const delta = event.key === "ArrowDown" ? 16 : -16;
              setHeight((value) => bound(value + delta));
            }
          }}
          onLostPointerCapture={() => stop(false)}
          onPointerCancel={() => stop(true)}
          onPointerDown={(event) => {
            if (props.disabled || event.button !== 0 || !event.isPrimary) {
              return;
            }
            // WebKit does not focus a button on mouse down. Route Escape to
            // the grip during a resize without stealing focus on touch.
            if (event.pointerType === "mouse") {
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
            }
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              height,
              id: event.pointerId,
              start: event.clientY,
            };
            setHeld(true);
          }}
          onPointerMove={(event) => {
            const gesture = drag.current;
            if (props.disabled || gesture?.id !== event.pointerId) {
              return;
            }
            const delta = event.clientY - gesture.start;
            setHeight(bound(gesture.height + delta));
            setTug(Math.max(-4, Math.min(5, delta / 18)));
          }}
          onPointerUp={() => stop(false)}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-6 overflow-visible"
            viewBox="0 0 42 42"
          >
            <defs>
              <filter
                id={gripFilter}
                x="-40%"
                y="-40%"
                width="180%"
                height="180%"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="3"
                  result="blur"
                />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
                />
              </filter>
            </defs>
            <g filter={`url(#${gripFilter})`}>
              {dots.map(({ x, y }) => (
                <motion.circle
                  key={`${x}:${y}`}
                  cx={x}
                  cy={y}
                  r={4.5}
                  fill="currentColor"
                  animate={{
                    scale: held ? 1.24 : 1,
                    x: held ? (25 - x) * 0.81 : 0,
                    y: held ? (25 - y) * 0.81 + tug : 0,
                  }}
                  transition={
                    reduced
                      ? DURATION_INSTANT
                      : { duration: held ? 0.13 : 0.26, ease: EASE_OUT }
                  }
                />
              ))}
            </g>
          </svg>
        </button>
      </div>
      {hint ? (
        <p className="mt-2 text-muted-foreground text-xs" id={`${field}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
