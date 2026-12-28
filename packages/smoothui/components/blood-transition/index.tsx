"use client";
import { cn } from "@repo/smoothui-utils";
import {
  type AnimationPlaybackControls,
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EASE_LINEAR } from "../../lib/animation";
import { type BloodPainter, useBloodOverlay } from "../../lib/blood-overlay";

const COLUMN = 24;
const LAG = 0.42;

export type BloodTransitionProps = ComponentPropsWithRef<"div"> & {
  children: ReactNode;
  /** Seconds for the whole sweep. The view changes halfway. */
  duration?: number;
  /** Change this key with the children to run the transition. */
  transitionKey: number | string;
};

/** Neighbouring columns fall together, so the edge hangs in lobes. */
const delay = (index: number, seed: number) =>
  LAG *
  (0.5 +
    0.3 * Math.sin(index * 0.55 + seed * 2.1) +
    0.2 * Math.sin(index * 1.7 + seed * 5.3));

export default function BloodTransition({
  children,
  className,
  duration = 1.5,
  transitionKey,
  ...props
}: BloodTransitionProps) {
  const [shown, setShown] = useState({ key: transitionKey, node: children });
  // Follow the current view, so the one that leaves is its latest version.
  if (shown.key === transitionKey && !Object.is(shown.node, children)) {
    setShown({ key: transitionKey, node: children });
  }
  const wanted = useRef({ key: transitionKey, node: children });
  const showing = useRef(transitionKey);
  const running = useRef(false);
  const swapped = useRef(false);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const sweep = useMotionValue(0);
  const reduced = useReducedMotion();
  const seconds = useRef(duration);

  const painter = useCallback<BloodPainter>(
    ({ bar, height, width }) => {
      const t = sweep.get();
      if (t <= 0 || t >= 1) {
        return false;
      }
      const count = Math.ceil(width / COLUMN) + 1;
      const travel = height + 120;
      const front = (phase: number, index: number, seed: number) => {
        const lag = delay(index, seed);
        const local = Math.min(1, Math.max(0, (phase - lag) / (1 - LAG)));
        return -60 + travel * local ** 1.7;
      };
      for (let index = 0; index < count; index++) {
        const lead = front(Math.min(1, t * 2), index, 1);
        const tail = t > 0.5 ? front(t * 2 - 1, index, 2) : -60;
        if (lead > -59 && tail < height + 59) {
          const x = index * COLUMN;
          bar(x, tail, x, Math.max(tail, lead), 25);
        }
      }
      return true;
    },
    [sweep],
  );
  const { canvas, wake } = useBloodOverlay(painter, { body: 1, linger: 0.2 });

  const swap = useCallback(() => {
    showing.current = wanted.current.key;
    setShown(wanted.current);
  }, []);
  useMotionValueEvent(sweep, "change", (t) => {
    wake();
    // Once per sweep: a later key waits for a curtain of its own.
    if (t >= 0.5 && t < 1 && !swapped.current) {
      swapped.current = true;
      swap();
    }
  });
  const run = useCallback(() => {
    if (reduced || !wake()) {
      swap();
      return;
    }
    running.current = true;
    swapped.current = false;
    sweep.jump(0);
    controls.current = animate(sweep, 1, {
      duration: Math.max(0.4, seconds.current),
      ease: EASE_LINEAR,
      onComplete: () => {
        running.current = false;
        // The key may have changed again while the curtain was draining.
        if (showing.current !== wanted.current.key) {
          run();
        }
      },
    });
  }, [reduced, swap, sweep, wake]);

  useEffect(() => {
    wanted.current = { key: transitionKey, node: children };
    seconds.current = duration;
    if (showing.current !== transitionKey && !running.current) {
      run();
    }
  }, [children, duration, run, transitionKey]);
  useEffect(
    () => () => {
      controls.current?.stop();
      running.current = false;
    },
    [],
  );

  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      {shown.key === transitionKey ? children : shown.node}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}
