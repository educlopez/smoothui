"use client";
import { useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef } from "react";
import { SPRING_SNAPPY } from "./animation";

/** Local coordinates relative to the centre, without React updates on move. */
export function usePointerPlane(resting: boolean, reduced: boolean | null) {
  const plane = useRef<HTMLDivElement>(null);
  const x = useSpring(0, SPRING_SNAPPY);
  const y = useSpring(0, SPRING_SNAPPY);
  const coords = useMotionValue("");
  const opacity = useMotionValue(resting ? 1 : 0);
  useEffect(() => {
    const host = plane.current?.parentElement;
    if (!host) {
      return;
    }
    const reset = () => {
      opacity.set(resting ? 1 : 0);
      x.jump(0);
      y.jump(0);
      coords.set(
        `${Math.round(host.clientWidth / 2)} × ${Math.round(host.clientHeight / 2)}`,
      );
    };
    const bounds = new ResizeObserver(reset);
    bounds.observe(host);
    if (reduced) {
      return () => bounds.disconnect();
    }
    const move = (event: PointerEvent) => {
      if (
        event.pointerType === "touch" ||
        !window.matchMedia("(hover: hover) and (pointer: fine)").matches
      ) {
        return;
      }
      const box = host.getBoundingClientRect();
      const px = event.clientX - box.left,
        py = event.clientY - box.top;
      coords.set(`${Math.round(px)} × ${Math.round(py)}`);
      x.set(px - box.width / 2);
      y.set(py - box.height / 2);
      opacity.set(1);
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    host.addEventListener("pointercancel", reset);
    return () => {
      bounds.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
      host.removeEventListener("pointercancel", reset);
    };
  }, [x, y, coords, opacity, reduced, resting]);
  return { coords, opacity, plane, x, y };
}
