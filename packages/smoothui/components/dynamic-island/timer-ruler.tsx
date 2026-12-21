"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

const values = Array.from({ length: 92 }, (_, i) => i);

export interface IslandTimerRulerProps {
  initialMinutes?: number;
}
export function IslandTimerRuler({
  initialMinutes = 17,
}: IslandTimerRulerProps) {
  const [minutes, setMinutes] = useState(
    Math.max(1, Math.min(90, Math.round(initialMinutes))),
  );
  const [seconds, setSeconds] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const reduced = useReducedMotion();
  const drag = useRef<{ id: number; x: number; at: number } | null>(null);
  const idle = deadline === 0;
  useEffect(() => {
    if (!deadline) {
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) {
        setDeadline(0);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [deadline]);
  const elapsed = idle ? minutes * 60 : seconds;
  const active = idle ? minutes : seconds / 60;
  const stamp = [Math.floor(elapsed / 60), elapsed % 60]
    .map((n, i) => (i === 1 ? String(n).padStart(2, "0") : n))
    .join(":");
  function setValue(next: number) {
    setMinutes(Math.max(1, Math.min(90, Math.round(next))));
  }
  return (
    <div
      className="w-[min(19.25rem,max(0px,calc(var(--island-width,100vw)_-_10px)))] max-w-full space-y-1 px-3 pt-2 pb-2.5 text-amber-ink"
      data-island-ruler=""
    >
      <div className="relative">
        <div
          aria-disabled={!idle}
          aria-label="Timer duration"
          aria-valuemax={90}
          aria-valuemin={1}
          aria-valuenow={minutes}
          aria-valuetext={`${minutes} minutes`}
          className="focus-ring relative h-14 cursor-ew-resize touch-none overflow-hidden rounded-lg outline-none [mask-image:linear-gradient(to_right,transparent,black_22%,black_78%,transparent)]"
          onKeyDown={(event) => {
            if (!idle) {
              return;
            }
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              setValue(minutes + (event.key === "ArrowRight" ? 1 : -1));
            } else if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              setValue(event.key === "Home" ? 1 : 90);
            }
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !idle) {
              return;
            }
            drag.current = {
              at: minutes,
              id: event.pointerId,
              x: event.clientX,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const { current } = drag;
            if (current?.id === event.pointerId) {
              setValue(current.at + (current.x - event.clientX) / 8);
            }
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            if (drag.current) {
              setValue(drag.current.at);
              drag.current = null;
            }
          }}
          role="slider"
          tabIndex={0}
        >
          <motion.div
            animate={{ x: -active * 8 }}
            className="pointer-events-none absolute bottom-1 left-1/2 flex h-11 items-end"
            initial={false}
            transition={
              reduced ? DURATION_INSTANT : { duration: 0.16, ease: EASE_OUT }
            }
          >
            {values.map((n) => (
              <span
                className="relative grid w-2 shrink-0 justify-items-center"
                key={n}
              >
                {n % 5 === 0 ? (
                  <span className="absolute bottom-8 translate-x-px font-mono text-[9px]">
                    {n}
                  </span>
                ) : null}
                <span
                  className="h-7 w-px origin-bottom bg-current"
                  style={{
                    opacity: n <= active ? 0.96 : 0.22,
                    transform: `scaleY(${0.37 + 0.63 * Math.exp(-Math.abs(n - active) / 13)})`,
                  }}
                />
              </span>
            ))}
          </motion.div>
        </div>
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[4px] border-x-transparent border-b-[6px] border-b-current"
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          className="focus-ring state-transition min-h-9 rounded-full bg-amber/15 px-3 text-xs outline-none hover:bg-amber/25"
          onClick={() => {
            if (idle) {
              setSeconds(minutes * 60);
              setDeadline(Date.now() + minutes * 60_000);
            } else {
              setDeadline(0);
            }
          }}
          type="button"
        >
          {idle ? "Start timer" : "Cancel timer"}
        </button>
        <time
          className="font-medium text-xl tabular-nums tracking-tight"
          dateTime={`PT${elapsed}S`}
        >
          {stamp}
        </time>
      </div>
    </div>
  );
}
