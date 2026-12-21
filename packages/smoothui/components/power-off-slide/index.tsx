"use client";

import ShineText from "@repo/smoothui/components/shine-text";
import { cn } from "@repo/smoothui-utils";
import { Power } from "lucide-react";
import {
  motion,
  useAnimation,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, spring } from "../../lib/animation";

const SLIDE_THRESHOLD = 160;
const SLIDE_MAX_DISTANCE = 168;

export interface PowerOffSlideProps {
  className?: string;
  disabled?: boolean;
  duration?: number;
  label?: string;
  onPowerOff?: () => void;
}

export default function PowerOffSlide({
  onPowerOff,
  label = "Slide to power off",
  className,
  duration = 2000,
  disabled = false,
}: PowerOffSlideProps) {
  const [phase, setPhase] = useState<"idle" | "settling" | "off">("idle");
  const isPoweringOff = phase === "off";
  const x = useMotionValue(0);
  const labelOpacity = useTransform(x, [0, SLIDE_MAX_DISTANCE], [1, 0.12]);
  const controls = useAnimation();
  const shouldReduceMotion = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isCommitting = useRef(false);
  const mounted = useRef(false);
  const transition = shouldReduceMotion ? DURATION_INSTANT : spring.moderate;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const complete = async () => {
    if (disabled || isCommitting.current) {
      return;
    }
    isCommitting.current = true;
    setPhase("settling");
    if (shouldReduceMotion) {
      x.set(SLIDE_MAX_DISTANCE);
    } else {
      await controls.start({ x: SLIDE_MAX_DISTANCE });
    }
    if (!mounted.current) {
      return;
    }
    setPhase("off");
    timer.current = setTimeout(() => {
      isCommitting.current = false;
      x.set(0);
      setPhase("idle");
    }, duration);
    onPowerOff?.();
  };

  const reset = () => {
    if (isCommitting.current) {
      return;
    }
    if (shouldReduceMotion) {
      x.set(0);
    } else {
      controls.start({ x: 0 });
    }
  };

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent) => {
    if (
      disabled ||
      event.type === "pointercancel" ||
      x.get() < SLIDE_THRESHOLD
    ) {
      reset();
      return;
    }
    complete();
  };

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div
        className={cn(
          "relative h-14 w-56 overflow-hidden rounded-full",
          isPoweringOff &&
            "has-focus-visible:ring-[3px] has-focus-visible:ring-ring/80",
        )}
      >
        <motion.span
          animate={{ opacity: isPoweringOff ? 0 : 1 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-input bg-secondary"
          initial={false}
          transition={transition}
        />
        <motion.span
          animate={{ opacity: isPoweringOff ? 0 : 1 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-1 left-12 grid select-none place-items-center px-1 text-center font-medium text-sm [--power-shine:var(--color-card)] dark:[--power-shine:var(--color-foreground)]"
          initial={false}
          transition={transition}
        >
          <motion.span
            style={{ opacity: shouldReduceMotion ? 1 : labelOpacity }}
          >
            {!isPoweringOff && (
              <ShineText
                baseColor="var(--color-muted-foreground)"
                duration={1}
                repeatDelay={0.18}
                shineColor="var(--power-shine)"
              >
                {label}
              </ShineText>
            )}
          </motion.span>
        </motion.span>
        <motion.span
          animate={{
            opacity: isPoweringOff ? 1 : 0,
            y: isPoweringOff || shouldReduceMotion ? 0 : 5,
          }}
          className="pointer-events-none absolute inset-0 grid place-items-center text-center font-light text-foreground text-xl"
          initial={false}
          role="status"
          transition={transition}
        >
          {isPoweringOff ? "Shutting down…" : ""}
        </motion.span>
        <motion.button
          animate={controls}
          aria-disabled={phase !== "idle" || undefined}
          aria-label="Power off"
          className={cn(
            "focus-ring absolute top-1 left-1 z-10 grid size-12 touch-pan-y place-items-center rounded-full border border-border bg-card text-destructive shadow-md outline-none focus-visible:ring-inset motion-safe:transition-opacity motion-safe:duration-150",
            disabled && "cursor-not-allowed opacity-60",
            !disabled &&
              phase === "idle" &&
              "cursor-grab active:cursor-grabbing",
            isPoweringOff && "pointer-events-none opacity-0",
          )}
          disabled={disabled}
          drag={disabled || phase !== "idle" ? false : "x"}
          dragConstraints={{ left: 0, right: SLIDE_MAX_DISTANCE }}
          dragElastic={0}
          dragMomentum={false}
          onClick={(event) => {
            if (event.detail === 0) {
              complete();
            }
          }}
          onDragEnd={handleDragEnd}
          style={{ x }}
          transition={transition}
          type="button"
        >
          <Power aria-hidden="true" size={30} />
        </motion.button>
      </div>
    </div>
  );
}
