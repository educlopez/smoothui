"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { type ReactNode, useEffect, useRef, useState } from "react";

/** Below this the row is where the page put it, so there is nothing to hide. */
const TOP = 120;
/** Ignores the jitter of a trackpad at rest. */
const STEP = 4;

/** Reading down hides the row; the first move up brings it back. */
function useScrollingDown(enabled: boolean) {
  const [down, setDown] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setDown(false);
      return;
    }
    last.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < TOP) {
        setDown(false);
      } else if (Math.abs(y - last.current) > STEP) {
        setDown(y > last.current);
      } else {
        return;
      }
      last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  return down;
}

/**
 * The breadcrumb row under the floating menu. The veil travels with it: down,
 * it covers the menu and the row; up, only the menu, so the text reaches the
 * top of the page.
 */
export function ReadingRow({
  children,
  className,
  contentClassName,
  pinned = false,
  veil,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Keeps the row in place, for panes that are laid out below it. */
  pinned?: boolean;
  veil?: ReactNode;
}) {
  const hidden = useScrollingDown(!pinned);

  return (
    <div
      className={cn(
        "not-prose sticky top-14 z-10 py-3 duration-300 ease-out motion-safe:transition-transform",
        hidden && "pointer-events-none -translate-y-14",
        className,
      )}
      data-reading-row={hidden ? "hidden" : "visible"}
    >
      {veil}
      <div
        className={cn(
          "flex items-center duration-150 ease-out motion-safe:transition-opacity",
          hidden && "opacity-0",
          contentClassName,
        )}
        inert={hidden}
      >
        {children}
      </div>
    </div>
  );
}
