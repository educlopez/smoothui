"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (notify: () => void) => {
  const preference = window.matchMedia(QUERY);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
};

const readPreference = () => window.matchMedia(QUERY).matches;
const renderStaticMarkup = () => true;

/**
 * For components that change their initial DOM or styles with the motion
 * preference. Render usable static content on the server and during hydration
 * before enabling any animation on the client.
 */
export const useHydrationSafeReducedMotion = () =>
  useSyncExternalStore(subscribe, readPreference, renderStaticMarkup);
