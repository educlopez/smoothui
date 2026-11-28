"use client";

import { useReducedMotion } from "motion/react";
import type { AIState } from "../ai-core";
import { Face } from "./face";
import LegacyOrbFace, {
  type AIOrbFaceProps as LegacyOrbFaceProps,
} from "./legacy";
import type { Pose } from "./types";

export { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE, POSES } from "./data";
export { EXPRESSIONS, type Expression, type ExpressionName } from "./legacy";
export type { EyeShape, Outcome, Pose } from "./types";
export { useTurn as useOrbFaceTurn } from "./use-turn";

const STATE_POSE: Record<AIState, Pose> = {
  done: "done",
  error: "blocked",
  idle: "idle",
  listening: "listening",
  streaming: "speaking",
  thinking: "thinking",
};

export interface AIOrbFaceProps extends LegacyOrbFaceProps {
  /** Agent pose from the portfolio. Overrides the coarse AI state. */
  pose?: Pose;
}

export default function AIOrbFace({
  pose,
  state = "idle",
  ...props
}: AIOrbFaceProps) {
  const reduce = Boolean(useReducedMotion());

  // Keep older custom geometry, reactive audio, and palette options working.
  if (
    pose === undefined &&
    (props.expression || props.amplitude !== undefined || props.colors)
  ) {
    return <LegacyOrbFace {...props} state={state} />;
  }

  return (
    <Face
      ariaLabel={props["aria-label"]}
      className={props.className}
      gaze={props.gaze}
      pose={pose ?? STATE_POSE[state]}
      reducedMotion={reduce}
      size={props.size ?? 168}
    />
  );
}
