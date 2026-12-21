"use client";

import * as React from "react";

/** Size used when the container cannot be measured (server render, jsdom). */
export const FALLBACK_CHART_SIZE = { height: 300, width: 600 } as const;

export interface ChartDimensions {
  height: number;
  width: number;
}

/**
 * Measures the element `ref` points to and follows its size. `height` fixes the height; otherwise the height comes
 * from the element itself (sized by `aspect-ratio` or by its parent). A zero measure falls back to
 * `FALLBACK_CHART_SIZE`, scaled to the aspect ratio when one is given.
 */
export function useChartDimensions(
  ref: React.RefObject<HTMLElement | null>,
  options: { height?: number; aspectRatio?: number } = {},
): ChartDimensions {
  const { height, aspectRatio } = options;
  const fallback = React.useMemo<ChartDimensions>(() => {
    const { width } = FALLBACK_CHART_SIZE;
    if (height !== undefined) {
      return { height, width };
    }
    if (aspectRatio && aspectRatio > 0) {
      return { height: Math.round(width / aspectRatio), width };
    }
    return { ...FALLBACK_CHART_SIZE };
  }, [height, aspectRatio]);
  const [size, setSize] = React.useState<ChartDimensions>(fallback);

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const read = () => {
      const rect = node.getBoundingClientRect();
      const width = rect.width > 0 ? rect.width : fallback.width;
      let measured = height ?? fallback.height;
      if (height === undefined) {
        if (rect.height > 0) {
          measured = rect.height;
        } else if (aspectRatio && aspectRatio > 0) {
          measured = width / aspectRatio;
        }
      }
      setSize((prev) =>
        Math.abs(prev.width - width) < 0.5 &&
        Math.abs(prev.height - measured) < 0.5
          ? prev
          : { height: measured, width },
      );
    };
    read();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, height, aspectRatio, fallback]);

  return size;
}

/** `"2 / 1"` → 2. Returns undefined for anything it cannot read. */
export function parseAspectRatio(
  value: string | number | undefined,
): number | undefined {
  if (value === undefined) {
    return;
  }
  if (typeof value === "number") {
    return value > 0 ? value : undefined;
  }
  const [w, h] = value.split("/").map((part) => Number.parseFloat(part.trim()));
  if (Number.isFinite(w) && Number.isFinite(h) && h > 0) {
    return w / h;
  }
  if (Number.isFinite(w) && w > 0 && h === undefined) {
    return w;
  }
}
