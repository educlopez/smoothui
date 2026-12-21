"use client";

import { type AnimationPlaybackControls, animate } from "motion/react";
import * as React from "react";
import { DURATION, EASE_IN_OUT, EASE_OUT } from "../../lib/animation";

/** A duration in seconds and a cubic-bezier easing, ready for a Motion `transition`. */
export interface ChartMotionValue {
  /** Seconds, as Motion for React expects. 0 renders at rest. */
  duration: number;
  /** A cubic-bezier tuple. */
  ease: readonly [number, number, number, number];
}

export interface ChartMotion {
  /** Hover emphasis and dimming. */
  hover: ChartMotionValue;
  /** True under `prefers-reduced-motion: reduce`: every chart renders at rest. */
  reduced: boolean;
  /** New data replacing old (morph, y-domain tween). */
  replace: ChartMotionValue;
  /** First appearance of the marks (clip reveal, grow, draw). */
  reveal: ChartMotionValue;
  /** The tooltip panel and crosshair following the pointer. */
  tooltip: ChartMotionValue;
}

const REVEAL: ChartMotionValue = { duration: DURATION.complex, ease: EASE_OUT };
const REPLACE: ChartMotionValue = {
  duration: DURATION.slow,
  ease: EASE_IN_OUT,
};
const TOOLTIP: ChartMotionValue = { duration: DURATION.fast, ease: EASE_OUT };
const HOVER: ChartMotionValue = { duration: DURATION.fast, ease: EASE_OUT };

/** The most items a stagger spreads out; later items share the last delay. */
export const STAGGER_MAX_ITEMS = 8;

/** Delay in seconds of item `index` in a stagger of `step` seconds after `start`, capped at `STAGGER_MAX_ITEMS`. */
export function staggerDelay(index: number, step: number, start = 0): number {
  return start + Math.min(Math.max(index, 0), STAGGER_MAX_ITEMS - 1) * step;
}

/**
 * Durations and easings for chart motion, from the SmoothUI animation scale (`lib/animation.ts`). Reduced motion turns
 * every one of them to 0. `revealMs` and `replaceMs` let a consumer override the reveal or replace time with the root
 * props (`animationDuration`, `yDomainTweenDuration`); they are ignored under reduced motion.
 */
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/**
 * `prefers-reduced-motion`, hydration-safe. Motion's `useReducedMotion` already reports true while React hydrates,
 * so the client's first render differed from the server HTML and React kept the server's attributes (fade-in parts
 * stuck at opacity 0). This reads false while hydrating and then updates, so React patches the DOM.
 */
export function useChartReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

export function useChartMotion(
  options: { revealMs?: number; replaceMs?: number } = {},
): ChartMotion {
  const reduced = useChartReducedMotion();
  const { revealMs, replaceMs } = options;
  return React.useMemo(() => {
    const at = (value: ChartMotionValue, ms?: number): ChartMotionValue => {
      if (reduced) {
        return { ...value, duration: 0 };
      }
      return ms === undefined
        ? value
        : { ...value, duration: Math.max(0, ms) / 1000 };
    };
    return {
      hover: at(HOVER),
      reduced,
      replace: at(REPLACE, replaceMs),
      reveal: at(REVEAL, revealMs),
      tooltip: at(TOOLTIP),
    };
  }, [reduced, revealMs, replaceMs]);
}

/**
 * Progress from 0 to 1 of the first appearance: 1 at once under reduced motion or when `enabled` is false. Restarts
 * when `replayKey` changes.
 */
export function useRevealProgress(
  intent: ChartMotionValue,
  enabled: boolean,
  replayKey?: unknown,
): number {
  const instant = !enabled || intent.duration <= 0;
  const [progress, setProgress] = React.useState(instant ? 1 : 0);
  // A new replay key starts again from 0, set while rendering so no frame shows the finished state first.
  const [replayed, setReplayed] = React.useState(replayKey);
  if (replayed !== replayKey) {
    setReplayed(replayKey);
    setProgress(0);
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: `replayKey` restarts the reveal.
  React.useEffect(() => {
    if (instant) {
      return;
    }
    const controls = animate(0, 1, {
      duration: intent.duration,
      ease: intent.ease,
      onComplete: () => setProgress(1),
      onUpdate: setProgress,
    });
    return () => controls.stop();
  }, [instant, intent.duration, intent.ease, replayKey]);
  return instant ? 1 : progress;
}

/**
 * A list of numbers that tweens from its previous value to the next one (same length) with the replace intent, and
 * snaps when the length changes or the duration is 0. Drives morphs of paths and of the y domain.
 */
export function useTweenedNumbers(
  target: readonly number[],
  intent: ChartMotionValue,
): number[] {
  const [current, setCurrent] = React.useState<number[]>(() => [...target]);
  const fromRef = React.useRef<number[]>([...target]);
  const controlsRef = React.useRef<AnimationPlaybackControls | null>(null);
  const key = target.join(",");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the contents of `target`.
  React.useEffect(() => {
    controlsRef.current?.stop();
    const from = fromRef.current;
    const to = [...target];
    if (
      intent.duration <= 0 ||
      from.length !== to.length ||
      from.every((v, i) => v === to[i])
    ) {
      fromRef.current = to;
      setCurrent(to);
      return;
    }
    controlsRef.current = animate(0, 1, {
      duration: intent.duration,
      ease: intent.ease,
      onComplete: () => {
        fromRef.current = to;
      },
      onUpdate: (t) => {
        const next = to.map((v, i) => {
          const a = from[i];
          return Number.isFinite(a) && Number.isFinite(v) ? a + (v - a) * t : v;
        });
        fromRef.current = next;
        setCurrent(next);
      },
    });
    return () => controlsRef.current?.stop();
  }, [key, intent.duration, intent.ease]);
  return current;
}

/** True while `ref` is on screen; endless effects (pulse, shimmer, live data) stop when it is not. */
export function useInView<T extends Element>(
  ref: React.RefObject<T | null>,
): boolean {
  const [inView, setInView] = React.useState(true);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return inView;
}
