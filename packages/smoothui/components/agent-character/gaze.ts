import { type RefObject, useEffect } from "react";

const REACH = 160;
const EASE = 0.14;
const MAX_X = 5;
const MAX_Y = 3.5;
const SETTLED = 0.01;

interface Eyes {
  x: number;
  y: number;
}

/** One listener and one frame loop, shared by every character on the page. */
const watchers = new Map<HTMLElement, Eyes>();
let pointer: { x: number; y: number } | null = null;
let frame = 0;

const step = () => {
  frame = 0;
  let moving = false;
  for (const [element, eyes] of watchers) {
    let targetX = 0;
    let targetY = 0;
    if (pointer) {
      const box = element.getBoundingClientRect();
      const deltaX = pointer.x - box.x - box.width / 2;
      const deltaY = pointer.y - box.y - box.height / 2;
      const distance = Math.hypot(deltaX, deltaY) || 1;
      const pull = Math.min(1, distance / REACH) / distance;
      targetX = deltaX * pull * MAX_X;
      targetY = deltaY * pull * MAX_Y;
    }
    if (
      Math.abs(targetX - eyes.x) < SETTLED &&
      Math.abs(targetY - eyes.y) < SETTLED
    ) {
      continue;
    }
    eyes.x += (targetX - eyes.x) * EASE;
    eyes.y += (targetY - eyes.y) * EASE;
    element.style.setProperty("--agent-gaze-x", `${eyes.x.toFixed(2)}%`);
    element.style.setProperty("--agent-gaze-y", `${eyes.y.toFixed(2)}%`);
    moving = true;
  }
  if (moving) {
    frame = requestAnimationFrame(step);
  }
};

const wake = () => {
  if (!frame) {
    frame = requestAnimationFrame(step);
  }
};

const handleMove = (event: PointerEvent) => {
  if (event.pointerType === "touch") {
    return;
  }
  pointer = { x: event.clientX, y: event.clientY };
  wake();
};

const handleLeave = () => {
  pointer = null;
  wake();
};

const watch = (element: HTMLElement) => {
  if (watchers.size === 0) {
    window.addEventListener("pointermove", handleMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);
  }
  watchers.set(element, { x: 0, y: 0 });
  if (pointer) {
    wake();
  }
  return () => {
    watchers.delete(element);
    element.style.removeProperty("--agent-gaze-x");
    element.style.removeProperty("--agent-gaze-y");
    if (watchers.size === 0) {
      window.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
    }
  };
};

/** Eyes follow a mouse or pen while `enabled`. */
export const useGaze = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
) => {
  useEffect(() => {
    if (enabled && ref.current) {
      return watch(ref.current);
    }
  }, [enabled, ref]);
};
