"use client";

import type * as React from "react";
import { useCallback } from "react";

/** A day of the week, 0 = Sunday. */
export type GanttWeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * First day of the week for a locale, from `Intl.Locale` week info (`getWeekInfo()`, or the older `weekInfo`
 * accessor), where 7 is Sunday. Falls back to Sunday when the runtime has no week data.
 */
export function ganttLocaleWeekStart(locale: string): GanttWeekDay {
  try {
    const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay?: number };
      weekInfo?: { firstDay?: number };
    };
    const firstDay =
      typeof intlLocale.getWeekInfo === "function"
        ? intlLocale.getWeekInfo().firstDay
        : intlLocale.weekInfo?.firstDay;
    if (typeof firstDay === "number" && firstDay >= 1 && firstDay <= 7) {
      return (firstDay % 7) as GanttWeekDay;
    }
  } catch {
    // An invalid tag, or a runtime without Intl.Locale: keep the Sunday default.
  }
  return 0;
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    (ref as React.RefObject<T | null>).current = value;
  }
}

/** One callback ref that writes the node to both refs. */
export function useMergedRefs<T>(
  a: React.Ref<T> | undefined,
  b: React.Ref<T> | undefined,
): React.RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      assignRef(a, node);
      assignRef(b, node);
    },
    [a, b],
  );
}
