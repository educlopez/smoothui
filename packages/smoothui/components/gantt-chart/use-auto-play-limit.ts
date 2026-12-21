"use client";

import * as React from "react";

/** How long an endless effect may play before it stops on its own. */
export const AUTO_PLAY_LIMIT_MS = 5000;

/**
 * True once `limitMs` has passed since `active` turned on, and false again whenever it turns off or `restartKey`
 * changes (a user action such as hovering may restart the effect).
 */
export function useAutoPlayLimit(
  active: boolean,
  restartKey: unknown = 0,
  limitMs: number = AUTO_PLAY_LIMIT_MS,
): boolean {
  const [expired, setExpired] = React.useState(false);
  // Reset while rendering when the run changes, so a stale "expired" never reaches the screen.
  const [run, setRun] = React.useState({ active, limitMs, restartKey });
  if (
    !(
      Object.is(run.active, active) &&
      Object.is(run.restartKey, restartKey) &&
      Object.is(run.limitMs, limitMs)
    )
  ) {
    setRun({ active, limitMs, restartKey });
    setExpired(false);
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: `restartKey` restarts the timer.
  React.useEffect(() => {
    if (!active) {
      return;
    }
    const id = window.setTimeout(() => setExpired(true), limitMs);
    return () => window.clearTimeout(id);
  }, [active, restartKey, limitMs]);
  return expired;
}
