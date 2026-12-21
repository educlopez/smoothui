"use client";

import {
  DURATION,
  DURATION_INSTANT,
  EASE_IN_OUT,
  EASE_OUT,
} from "../../lib/animation";

export interface SceneProps {
  /** The caller owns the state and the focus target. */
  active: boolean;
  /** Playback multiplier for inspecting choreography, from 0.25 to 2. */
  playbackRate?: number;
}
export const sceneTiming = (reduced: boolean | null, playbackRate = 1) => {
  const rate = Number.isFinite(playbackRate)
    ? Math.min(2, Math.max(0.25, playbackRate))
    : 1;
  const timing = (phase = 0, travel = false) =>
    reduced
      ? DURATION_INSTANT
      : {
          delay: (phase * DURATION.fast) / rate,
          duration: DURATION.default / rate,
          ease: travel ? EASE_IN_OUT : EASE_OUT,
        };
  return { rate, reduced, timing };
};
