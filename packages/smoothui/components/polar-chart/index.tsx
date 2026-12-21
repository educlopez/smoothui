"use client";

/**
 * The polar core of SmoothUI charts. Pie, ring, radar, sunburst, radial chart and gauge roots measure with
 * `usePolarFrame`, draw in `PolarFrame` and share the geometry and strings below. Built on `@repo/chart`.
 */
export type {
  PolarDitherArc,
  PolarDitherDefaults,
  PolarDitherOptions,
  PolarDitherPatternProps,
  PolarDitherRect,
  ResolvedPolarDither,
} from "./polar-dither";
export {
  linearDitherTile,
  PolarDitherPattern,
  polarDitherLit,
  polarDitherTile,
  resolvePolarDither,
} from "./polar-dither";
export type { PolarChartMessages } from "./polar-messages";
export { polarChartMessages, usePolarMessages } from "./polar-messages";
export type {
  PolarA11yProps,
  PolarFrameState,
  PolarLayer,
  PolarLayerComponent,
  PolarMessagesInput,
  PolarRootProps,
} from "./polar-root";
export {
  formatShare,
  hasPolarChild,
  hoverTransition,
  nextPolarIndex,
  PolarFrame,
  polarPoint,
  polarTextAnchor,
  useActiveIndex,
  usePolarFrame,
  withPolarLayer,
  withPolarMessages,
} from "./polar-root";
export {
  arcBoundingBox,
  cartesianToAngle,
  createRadialScale,
  DEG,
  domainTicks,
  niceDomain,
  normalizeAngleFrom,
  polarToCartesian,
  radialArcPath,
  radialNumberAt,
  radialStrokePath,
  radialWedgePath,
} from "./radial-geometry";
export type { RadialChartMessages } from "./radial-messages";
export { radialChartMessages, useRadialMessages } from "./radial-messages";
