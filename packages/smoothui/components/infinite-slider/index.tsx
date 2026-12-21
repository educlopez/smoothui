"use client";

import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import useMeasure from "react-use-measure";
import { advanceBelt } from "./phase";

export interface InfiniteSliderProps {
  children: ReactNode;
  className?: string;
  direction?: "horizontal" | "vertical";
  gap?: number;
  paused?: boolean;
  reverse?: boolean;
  speed?: number;
  speedOnHover?: number;
}

export default function InfiniteSlider({
  children,
  gap = 16,
  speed = 100,
  paused = false,
  speedOnHover,
  direction = "horizontal",
  reverse = false,
  className,
}: InfiniteSliderProps) {
  const horizontal = direction === "horizontal";
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 0;
  const host = useRef<HTMLDivElement>(null);
  const [measureHost, frame] = useMeasure();
  const setHost = useCallback(
    (node: HTMLDivElement | null) => {
      host.current = node;
      measureHost(node);
    },
    [measureHost],
  );
  const [measureRun, run] = useMeasure();
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const inView = useInView(host);
  const reduce = useReducedMotion();
  const displacement = useMotionValue(0);
  const velocity = useRef(0);
  const span = (horizontal ? run.width : run.height) + safeGap;
  const frameSpan = horizontal ? frame.width : frame.height;
  const copies =
    span > safeGap
      ? Math.min(20, Math.max(2, Math.ceil(frameSpan / span) + 1))
      : 2;
  const chosenSpeed = hovering ? (speedOnHover ?? speed) : speed;
  const rate = Number.isFinite(chosenSpeed) ? Math.max(0, chosenSpeed) : 0;

  useEffect(() => {
    if (reduce) {
      displacement.jump(0);
    }
    if (
      !inView ||
      reduce ||
      focused ||
      paused ||
      rate === 0 ||
      span <= safeGap
    ) {
      velocity.current = 0;
      return;
    }
    let timer = 0;
    let previous: number | undefined;
    function tick(now: number) {
      const dt = previous === undefined ? 0 : Math.min(48, now - previous);
      previous = now;
      const next = advanceBelt(
        displacement.get(),
        velocity.current,
        reverse ? rate : -rate,
        dt,
        span,
      );
      velocity.current = next.velocity;
      displacement.set(next.position);
      timer = requestAnimationFrame(tick);
    }
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [
    displacement,
    focused,
    inView,
    paused,
    rate,
    reduce,
    reverse,
    safeGap,
    span,
  ]);

  return (
    <motion.div
      className={cn("overflow-hidden motion-reduce:overflow-auto", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
      onFocus={() => setFocused(true)}
      onHoverEnd={() => setHovering(false)}
      onHoverStart={() => setHovering(true)}
      ref={setHost}
    >
      <motion.div
        className="motion-reduce:transform-none! flex w-max"
        data-infinite-belt=""
        style={{
          flexDirection: horizontal ? "row" : "column",
          gap: safeGap,
          x: horizontal ? displacement : 0,
          y: horizontal ? 0 : displacement,
        }}
      >
        <div
          className="flex shrink-0"
          ref={measureRun}
          style={{ flexDirection: horizontal ? "row" : "column", gap: safeGap }}
        >
          {children}
        </div>
        {Array.from({ length: copies - 1 }, (_, index) => (
          <div
            className="pointer-events-none flex shrink-0 motion-reduce:hidden"
            inert
            // biome-ignore lint/suspicious/noArrayIndexKey: visual, interchangeable replicas have no application identity.
            key={index}
            style={{
              flexDirection: horizontal ? "row" : "column",
              gap: safeGap,
            }}
          >
            {children}
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}
