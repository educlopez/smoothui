"use client";

import { useEffect, useState } from "react";

const HOVER_CAPABLE_QUERY = "(hover: hover) and (pointer: fine)";

/**
 * Reports whether the active pointer supports true hover (`hover: hover` +
 * `pointer: fine`). Pass `enabled = false` to skip listening when hover
 * motion is disabled by props.
 */
export const useHoverCapable = (enabled = true): boolean => {
  const [isHoverCapable, setIsHoverCapable] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !window.matchMedia) {
      setIsHoverCapable(false);
      return;
    }

    const mediaQuery = window.matchMedia(HOVER_CAPABLE_QUERY);
    setIsHoverCapable(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setIsHoverCapable(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [enabled]);

  return isHoverCapable;
};
