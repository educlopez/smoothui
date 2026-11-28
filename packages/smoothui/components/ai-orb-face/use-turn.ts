"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OUTCOME_MS, OUTCOMES, TURN } from "./data";
import type { Pose } from "./types";

/**
 * Plays one agent turn on the face: listening, thinking, speaking, then a
 * random outcome (done, review or blocked) before it rests again.
 */
export function useTurn() {
  const [pose, setPose] = useState<Pose | null>(null);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    for (const timer of timers.current) {
      window.clearTimeout(timer);
    }
    timers.current = [];
    setPose(null);
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(() => {
    stop();
    const outcome =
      OUTCOMES[Math.floor(Math.random() * OUTCOMES.length)] ?? "done";
    const steps = [...TURN, { ms: OUTCOME_MS, pose: outcome }];
    let at = 0;
    for (const step of steps) {
      timers.current.push(window.setTimeout(() => setPose(step.pose), at));
      at += step.ms;
    }
    timers.current.push(window.setTimeout(() => setPose(null), at));
  }, [stop]);

  return { play, playing: pose !== null, pose, stop };
}
