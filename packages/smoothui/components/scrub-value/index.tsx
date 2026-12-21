"use client";

import { cn } from "@repo/smoothui-utils";
import { Triangle } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DURATION, DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface ScrubValueProps {
  className?: string;
  defaultValue?: number;
  disabled?: boolean;
  /** Value at which the visual fill reaches the end when max is not set. */
  fillMax?: number;
  label: string;
  max?: number;
  min?: number;
  name?: string;
  onValueChange?: (value: number | null) => void;
  /** How many units one horizontal pixel changes before step snapping. */
  sensitivity?: number;
  step?: number;
  unit?: string;
  value?: number | null;
}

export default function ScrubValue({
  className,
  defaultValue = 0,
  disabled,
  fillMax = 100,
  label,
  max = Number.POSITIVE_INFINITY,
  min = Number.NEGATIVE_INFINITY,
  name,
  onValueChange,
  sensitivity = 0.68,
  step = 0.1,
  unit,
  value,
}: ScrubValueProps) {
  const [current, setCurrent] = useState<number | null>(defaultValue);
  const [badge, setBadge] = useState<{ x: number; y: number; delta: number }>();
  const [pointer, setPointer] = useState<{ x: number; y: number }>();
  const [pointerFocus, setPointerFocus] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    originX: number;
    initial: number;
    previous: number | null;
    last: number;
    moved: boolean;
  }>(null);
  const reduced = useReducedMotion();
  const labelId = useId();
  const amount = value === undefined ? current : value;
  const display = amount ?? 0;
  const increment = Number.isFinite(step) && step > 0 ? step : 0.1;
  const scale =
    Number.isFinite(sensitivity) && sensitivity > 0 ? sensitivity : 0.68;
  const fillStart = Number.isFinite(min) ? min : 0;
  const fillEnd = Number.isFinite(max) ? max : fillMax;
  const fillRange = fillEnd - fillStart;
  const fill =
    fillRange > 0
      ? Math.min(
          1,
          Math.max(0, ((amount ?? fillStart) - fillStart) / fillRange),
        )
      : 0;

  const update = (next: number | null) => {
    setCurrent(next);
    onValueChange?.(next);
  };

  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const end = (cancel = false) => {
    const gesture = drag.current;
    if (!gesture) {
      return;
    }
    drag.current = null;
    const handle = surface.current;
    if (handle?.hasPointerCapture(gesture.id)) {
      handle.releasePointerCapture(gesture.id);
    }
    if (cancel && gesture.previous !== gesture.last) {
      update(gesture.previous);
    }
    setBadge(undefined);
  };

  return (
    <>
      {name ? (
        <input
          disabled={disabled}
          name={name}
          type="hidden"
          value={amount ?? ""}
        />
      ) : null}
      <div
        aria-disabled={disabled || undefined}
        aria-labelledby={labelId}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuenow={display}
        aria-valuetext={unit ? `${display} ${unit}` : undefined}
        className={cn(
          "focus-ring relative isolate flex h-11 w-40 max-w-full cursor-ew-resize touch-none select-none items-center gap-1 overflow-hidden rounded-xl border border-border bg-card px-2.5 text-sm outline-none focus-visible:ring-inset aria-disabled:cursor-not-allowed focus-visible:data-[pointer-focus=true]:ring-0",
          pointer && !disabled && "cursor-none",
          className,
        )}
        data-pointer-focus={pointerFocus}
        data-scrub-surface=""
        onBlur={() => setPointerFocus(false)}
        onKeyDown={(event) => {
          setPointerFocus(false);
          if (event.key === "Escape" && drag.current) {
            event.preventDefault();
            end(true);
            return;
          }
          if (disabled || drag.current) {
            return;
          }
          const up = ["ArrowUp", "ArrowRight"].includes(event.key);
          const down = ["ArrowDown", "ArrowLeft"].includes(event.key);
          const direction = Number(up) - Number(down);
          if (direction === 0) {
            return;
          }
          event.preventDefault();
          const next = clamp(
            Number((display + direction * increment).toPrecision(12)),
          );
          if (next !== display) {
            update(next);
          }
        }}
        onLostPointerCapture={() => {
          if (drag.current) {
            setPointer(undefined);
            end(true);
          }
        }}
        onPointerCancel={() => {
          setPointer(undefined);
          end(true);
        }}
        onPointerDown={(event) => {
          if (
            disabled ||
            !event.isPrimary ||
            event.button !== 0 ||
            drag.current
          ) {
            return;
          }
          event.preventDefault();
          setPointerFocus(true);
          event.currentTarget.focus({ preventScroll: true });
          const initial = display;
          drag.current = {
            id: event.pointerId,
            initial,
            last: initial,
            moved: false,
            originX: event.clientX,
            previous: amount,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerLeave={() => {
          if (!drag.current) {
            setPointer(undefined);
          }
        }}
        onPointerMove={(event) => {
          if (!disabled && event.pointerType === "mouse") {
            setPointer({ x: event.clientX, y: event.clientY });
          }
          const gesture = drag.current;
          if (gesture?.id !== event.pointerId) {
            return;
          }
          const distance = event.clientX - gesture.originX;
          if (!gesture.moved && Math.abs(distance) < 3) {
            return;
          }
          gesture.moved = true;
          const offset = distance * scale;
          const steps =
            Math.sign(offset) * Math.round(Math.abs(offset) / increment);
          const next = clamp(
            Number((gesture.initial + steps * increment).toPrecision(12)),
          );
          if (next !== gesture.last) {
            gesture.last = next;
            update(next);
          }
          setBadge({
            delta: Number((next - gesture.initial).toPrecision(12)),
            x: event.clientX,
            y: event.clientY,
          });
        }}
        onPointerUp={(event) => {
          if (drag.current?.id !== event.pointerId) {
            return;
          }
          const { bottom, left, right, top } =
            event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < left ||
            event.clientX > right ||
            event.clientY < top ||
            event.clientY > bottom
          ) {
            setPointer(undefined);
          }
          end();
        }}
        ref={surface}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 origin-left bg-foreground/15"
          data-scrub-fill=""
          style={{ transform: `scaleX(${fill})` }}
        />
        <span className="mr-auto truncate text-foreground" id={labelId}>
          {label}
        </span>
        <span
          className="shrink-0 font-medium text-foreground tabular-nums"
          data-scrub-value=""
        >
          {display}
        </span>
        {unit ? (
          <span className="shrink-0 text-muted-foreground">{unit}</span>
        ) : null}
      </div>
      {typeof document === "undefined"
        ? null
        : createPortal(
            <>
              {pointer && !disabled ? (
                <span
                  aria-hidden="true"
                  className="dark pointer-events-none fixed top-0 left-0 z-[100] text-foreground"
                  data-scrub-cursor=""
                  style={{
                    transform: `translate3d(${pointer.x}px,${pointer.y}px,0)`,
                  }}
                >
                  <span className="absolute flex -translate-x-1/2 -translate-y-1/2 gap-0.5 drop-shadow-sm">
                    <Triangle
                      className="-rotate-90"
                      size={9}
                      strokeWidth={2.5}
                    />
                    <Triangle
                      className="rotate-90"
                      size={9}
                      strokeWidth={2.5}
                    />
                  </span>
                </span>
              ) : null}
              <AnimatePresence>
                {badge ? (
                  <motion.div
                    animate={{ opacity: 1 }}
                    aria-hidden="true"
                    className="dark pointer-events-none fixed top-0 left-0 z-[100] text-foreground"
                    data-scrub-follower=""
                    exit={{ opacity: 0 }}
                    initial={reduced ? false : { opacity: 0 }}
                    style={{
                      transform: `translate3d(${badge.x}px,${badge.y}px,0)`,
                    }}
                    transition={
                      reduced
                        ? DURATION_INSTANT
                        : { duration: DURATION.fast, ease: EASE_OUT }
                    }
                  >
                    <span className="absolute bottom-4 left-0 min-w-max -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 font-medium text-background text-xs tabular-nums shadow-sm">
                      {badge.delta > 0 ? "+" : ""}
                      {badge.delta}
                    </span>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body,
          )}
    </>
  );
}
