import type { EyeShape, Outcome, Pose } from "./types";

export const POSES: readonly Pose[] = [
  "idle",
  "listening",
  "thinking",
  "speaking",
  "paused",
  "review",
  "done",
  "blocked",
];

/** Eye geometry per pose, in the face's 100×100 viewBox. */
export const EYES: Record<Pose, EyeShape> = {
  blocked: [17, 17, -1, 5, 11.5],
  done: [29, 29, 0, -4, 12.5],
  idle: [30, 30, -1.5, -3, 11.5],
  listening: [36, 36, 0, -10, 14],
  paused: [30, 30, -1.5, -3, 11.5],
  review: [29, 31, 4, -3, 11.5],
  speaking: [30, 30, 0, -3, 11.5],
  thinking: [21, 26, 4, -8, 11.5],
};

/** Poses where the eyes follow the pointer. */
export const FOLLOWS_POINTER: ReadonlySet<Pose> = new Set([
  "idle",
  "listening",
  "speaking",
]);

export const DEFAULT_SIZE = 168;
export const MIN_SIZE = 96;
export const MAX_SIZE = 220;

/** One scripted turn: how long each pose holds before the next. */
export const TURN: readonly { ms: number; pose: Pose }[] = [
  { ms: 1400, pose: "listening" },
  { ms: 1300, pose: "thinking" },
  { ms: 2600, pose: "speaking" },
];
export const OUTCOME_MS = 2200;
export const OUTCOMES: readonly Outcome[] = ["done", "review", "blocked"];
