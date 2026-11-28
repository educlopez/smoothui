"use client";

import { type RefObject, useEffect } from "react";

const SETTLED = 0.04;

/**
 * Eases the eyes toward a mouse pointer by writing `--gaze-x` / `--gaze-y`
 * (percent of the face) on `root`. Touch, reduced motion and hidden tabs
 * keep the eyes centered. `strength` softens the gaze while speaking.
 */
export function usePointerGaze(
  root: RefObject<HTMLElement | null>,
  active: boolean,
  strength = 1
) {
  useEffect(() => {
    const element = root.current;
    if (!(active && element)) {
      return;
    }
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    let frame = 0;
    let last = 0;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let cursor: { x: number; y: number } | null = null;

    const write = () => {
      element.style.setProperty("--gaze-x", `${x.toFixed(2)}%`);
      element.style.setProperty("--gaze-y", `${y.toFixed(2)}%`);
    };

    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      x = 0;
      y = 0;
      targetX = 0;
      targetY = 0;
      element.style.removeProperty("--gaze-x");
      element.style.removeProperty("--gaze-y");
    };

    const step = (time: number) => {
      frame = 0;
      // Framerate-independent easing: faster toward a pointer, slower home.
      const elapsed = Math.min(time - (last || time - 16), 46);
      const weight = 1 - Math.exp(-elapsed / (cursor ? 57 : 112));
      last = time;
      x += (targetX - x) * weight;
      y += (targetY - y) * weight;
      if (Math.abs(x - targetX) + Math.abs(y - targetY) < SETTLED) {
        x = targetX;
        y = targetY;
        last = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
      write();
    };

    const aim = () => {
      if (reducedMotion.matches || !finePointer.matches || document.hidden) {
        reset();
        return;
      }
      const box = element.getBoundingClientRect();
      const dx = cursor ? cursor.x - box.left - box.width / 2 : 0;
      const dy = cursor ? cursor.y - box.top - box.height / 2 : 0;
      // The floor keeps a nearby pointer from snapping the eyes to the edge.
      const distance = Math.hypot(dx, dy, Math.max(39, box.width * 0.51));
      targetX = (14 * strength * dx) / distance;
      targetY = (10.2 * strength * dy) / distance;
      if (!frame && Math.abs(x - targetX) + Math.abs(y - targetY) >= SETTLED) {
        frame = requestAnimationFrame(step);
      }
    };

    const leave = () => {
      cursor = null;
      aim();
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "mouse") {
          cursor = { x: event.clientX, y: event.clientY };
          aim();
        }
      },
      options
    );
    document.documentElement.addEventListener("pointerleave", leave, options);
    window.addEventListener("blur", leave, options);
    window.addEventListener("scroll", aim, { ...options, capture: true });
    window.addEventListener("resize", aim, options);
    reducedMotion.addEventListener("change", aim, options);
    finePointer.addEventListener("change", aim, options);
    document.addEventListener("visibilitychange", leave, options);

    return () => {
      controller.abort();
      reset();
    };
  }, [active, root, strength]);
}
