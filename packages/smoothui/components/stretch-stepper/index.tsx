"use client";
import { cn } from "@repo/smoothui-utils";
import { Minus, Plus, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT, SPRING_SNAPPY } from "../../lib/animation";

export interface StretchStepperProps {
  className?: string;
  defaultValue?: number;
  max?: number;
  min?: number;
  onValueChange?: (value: number) => void;
}
export default function StretchStepper({
  className,
  defaultValue = 0,
  min = 0,
  max = 99,
  onValueChange,
}: StretchStepperProps) {
  const [value, setValue] = useState(defaultValue);
  const [side, setSide] = useState(0);
  const [reset, setReset] = useState(false);
  const [pulling, setPulling] = useState(false);
  const shiftTarget = useMotionValue(0);
  const shift = useSpring(shiftTarget, SPRING_SNAPPY);
  const pullTarget = useMotionValue(0);
  const pull = useSpring(pullTarget, SPRING_SNAPPY);
  const current = useRef(defaultValue);
  const delay = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeat = useRef<ReturnType<typeof setInterval>>(undefined);
  const origin = useRef<{
    axis: "x" | "y" | null;
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const reduced = useReducedMotion();
  function stop() {
    clearTimeout(delay.current);
    clearInterval(repeat.current);
  }
  useEffect(
    () => () => {
      clearTimeout(delay.current);
      clearInterval(repeat.current);
    },
    [],
  );
  const change = (n: number) => {
    const next = Math.max(min, Math.min(max, n));
    if (current.current !== next) {
      current.current = next;
      setValue(next);
      onValueChange?.(next);
    }
  };
  const down = (event: PointerEvent<HTMLButtonElement>, dir: number) => {
    if (event.currentTarget.disabled || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    stop();
    setSide(dir);
    moveX(dir * 42);
    const step = () => {
      change(current.current + dir);
      if (dir < 0 ? current.current <= min : current.current >= max) {
        stop();
        return false;
      }
      return true;
    };
    if (!step()) {
      return;
    }
    delay.current = setTimeout(() => {
      repeat.current = setInterval(step, 94);
    }, 340);
  };
  const up = () => {
    stop();
    setSide(0);
    moveX(0);
  };
  const travel = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  function moveX(distance: number, tracking = false) {
    const next = reduced ? 0 : distance;
    shiftTarget.set(next);
    if (tracking || reduced) {
      shift.jump(next);
    }
  }
  const setPull = (distance: number, tracking = false) => {
    pullTarget.set(distance);
    if (tracking || reduced) {
      pull.jump(distance);
    }
  };
  const cancelPull = () => {
    if (origin.current === null) {
      return;
    }
    origin.current = null;
    setSide(0);
    moveX(0);
    setPulling(false);
    setPull(reset ? 44 : 0);
  };
  return (
    <div
      className={cn(
        "dark relative isolate inline-flex h-14 w-[9.5rem] touch-none select-none items-center justify-between rounded-full p-1.5 text-foreground",
        className,
      )}
    >
      <motion.div
        animate={{ scaleX: reduced || side === 0 ? 1 : 1.13 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-smooth-200 shadow-inner"
        style={{ transformOrigin: side === 1 ? "left" : "right" }}
        transition={travel}
      />
      {[-1, 1].map((dir) => {
        const Icon = dir < 0 ? Minus : Plus;
        return (
          <button
            aria-label={dir < 0 ? "Decrease" : "Increase"}
            className="focus-ring state-transition relative grid size-11 cursor-pointer touch-none place-items-center rounded-full text-muted-foreground outline-none enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            disabled={dir < 0 ? value <= min : value >= max}
            key={dir}
            onClick={(event) => {
              if (event.detail === 0) {
                change(current.current + dir);
              }
            }}
            onLostPointerCapture={up}
            onPointerCancel={up}
            onPointerDown={(event) => down(event, dir)}
            onPointerUp={up}
            type="button"
          >
            <Icon aria-hidden="true" className="size-5 stroke-[1.35]" />
          </button>
        );
      })}
      {reset || pulling ? (
        <button
          aria-label={min === 0 ? "Reset to zero" : "Reset to minimum"}
          disabled={!reset}
          className="focus-ring absolute inset-x-0 top-1 mx-auto grid size-11 place-items-center rounded-full outline-none"
          onClick={() => {
            change(min);
            setReset(false);
            setPull(0);
          }}
          type="button"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      ) : null}
      <motion.button
        aria-label={`Current value: ${value}`}
        className="focus-ring absolute top-2 left-[calc(50%-1.25rem)] z-10 grid size-10 cursor-grab touch-none place-items-center overflow-hidden rounded-full bg-smooth-400 font-semibold text-lg tabular-nums outline-none active:cursor-grabbing"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            change(current.current + (event.key === "ArrowRight" ? 1 : -1));
          }
          if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            setReset(true);
            setPull(44);
          }
          if (event.key === "Escape") {
            origin.current = null;
            setSide(0);
            moveX(0);
            setPulling(false);
            setReset(false);
            setPull(0);
          }
        }}
        onLostPointerCapture={cancelPull}
        onPointerCancel={cancelPull}
        onPointerDown={(event) => {
          if (event.button !== 0 || reset) {
            return;
          }
          event.preventDefault();
          origin.current = {
            axis: null,
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const { current: drag } = origin;
          if (!drag || drag.id !== event.pointerId) {
            return;
          }
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (!drag.axis && Math.hypot(dx, dy) >= 6) {
            drag.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
          }
          if (drag.axis === "x") {
            moveX(Math.max(-48, Math.min(48, dx)), true);
            setSide(Math.abs(dx) >= 13 ? Math.sign(dx) : 0);
          }
          if (drag.axis === "y") {
            const distance = Math.min(60, Math.max(0, dy));
            setPull(distance, true);
            setPulling(distance > 15);
          }
        }}
        onPointerUp={(event) => {
          const { current: drag } = origin;
          if (!drag || drag.id !== event.pointerId) {
            return;
          }
          const dx = event.clientX - drag.x;
          const keep = drag.axis === "y" && event.clientY - drag.y > 22;
          origin.current = null;
          if (drag.axis === "x" && Math.abs(dx) >= 30) {
            change(current.current + Math.sign(dx));
          }
          moveX(0);
          setSide(0);
          setPulling(false);
          setReset(keep);
          setPull(keep ? 44 : 0);
        }}
        style={{ x: shift, y: pull }}
        transition={travel}
        type="button"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -7 }}
            initial={{ opacity: 0, y: reduced ? 0 : 7 }}
            key={value}
            transition={{
              duration: reduced ? DURATION_INSTANT.duration : 0.16,
              ease: EASE_OUT,
            }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
