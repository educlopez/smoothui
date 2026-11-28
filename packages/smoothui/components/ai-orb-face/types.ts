export type Pose =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "paused"
  | "review"
  | "done"
  | "blocked";

/** The poses a turn can end on. */
export type Outcome = "done" | "review" | "blocked";

/** Left eye height, right eye height, x offset, y offset, half the spacing. */
export type EyeShape = readonly [number, number, number, number, number];
