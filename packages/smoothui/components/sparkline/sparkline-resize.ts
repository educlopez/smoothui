"use client";

import { type RefObject, useLayoutEffect, useState } from "react";

type Listener = (width: number) => void;

let observer: ResizeObserver | null = null;
const listeners = new Map<Element, Listener>();

function shared(): ResizeObserver | null {
  if (typeof ResizeObserver === "undefined") {
    return null;
  }
  if (!observer) {
    observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        listeners.get(entry.target)?.(entry.contentRect.width);
      }
    });
  }
  return observer;
}

/** Width used when the element cannot be measured (server render, jsdom). */
export const SPARKLINE_FALLBACK_WIDTH = 120;

/**
 * The width of `ref`, followed through one ResizeObserver shared by every sparkline on the page. With `fixed` set it
 * returns that width and measures nothing.
 */
export function useSparklineWidth(
  ref: RefObject<HTMLElement | null>,
  fixed?: number,
): number {
  const [width, setWidth] = useState(fixed ?? SPARKLINE_FALLBACK_WIDTH);
  useLayoutEffect(() => {
    if (fixed !== undefined) {
      return;
    }
    const node = ref.current;
    if (!node) {
      return;
    }
    const read = (w: number) =>
      setWidth((prev) => (w > 0 && Math.abs(prev - w) >= 0.5 ? w : prev));
    read(node.getBoundingClientRect().width);
    const ro = shared();
    if (!ro) {
      return;
    }
    listeners.set(node, read);
    ro.observe(node);
    return () => {
      ro.unobserve(node);
      listeners.delete(node);
    };
  }, [ref, fixed]);
  return fixed ?? width;
}
