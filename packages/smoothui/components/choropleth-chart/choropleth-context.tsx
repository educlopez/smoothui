"use client";

import type {
  ChartFormatters,
  ChartMargin,
  ChartMotion,
} from "@repo/smoothui/components/chart";
import type { GeoPath, GeoProjection } from "d3-geo";
import * as React from "react";
import type {
  ChoroplethCameraTransform,
  ChoroplethFeatureData,
} from "./choropleth-geometry";

/** A feature as the parts see it: projected once per size. */
export interface ChoroplethFeatureEntry {
  centroid: [number, number];
  /** SVG path in projected (camera-free) coordinates. */
  d: string;
  feature: ChoroplethFeatureData;
  index: number;
  key: string;
  name: string;
  value: number | null;
}

/** What the pointer or the keyboard is on. */
export type ChoroplethActive =
  | { kind: "feature"; index: number; source: "pointer" | "keyboard" }
  | { kind: "marker"; key: string; label: string; point: [number, number] };

export interface ChoroplethContextValue {
  active: ChoroplethActive | null;
  camera: ChoroplethCameraTransform;
  /** Duration in seconds and easing of camera flights (0 under reduced motion). */
  cameraTransition: {
    duration: number;
    ease: [number, number, number, number];
  };
  chartId: string;
  clickToZoom: boolean;
  /** True right after a drag, so the click that ends it does not focus. */
  consumeDrag: () => boolean;
  features: ChoroplethFeatureEntry[];
  /** Key of the feature or marker the camera is focused on. */
  focusedKey: string | null;
  focusFeature: (indexOrKey: number | string) => void;
  focusMaxZoom: number;
  focusPoint: (coordinates: [number, number], key?: string) => void;
  format: ChartFormatters;
  height: number;
  /** Space around the plot; screen points from `toScreen` are inside it. */
  margin: ChartMargin;
  motion: ChartMotion;
  path: GeoPath;
  /** Pointer position inside the plot, in pixels, while the pointer drives the tooltip. */
  pointer: [number, number] | null;
  projection: GeoProjection;
  reset: () => void;
  /** 0 → 1 while the map first appears. */
  revealProgress: number;
  setActive: (active: ChoroplethActive | null) => void;
  setPointer: (pointer: [number, number] | null) => void;
  /** Projected point → pixel on screen (after the camera). */
  toScreen: (point: [number, number]) => [number, number];
  /** Lowest and highest value of the features, or null without values. */
  valueExtent: [number, number] | null;
  /** Plot size, inside the margin. */
  width: number;
  zoomBy: (factor: number) => void;
}

const ChoroplethContext = React.createContext<ChoroplethContextValue | null>(
  null,
);

export const ChoroplethProvider = ChoroplethContext.Provider;

/** Everything a part of a choropleth needs. Throws outside `ChoroplethChart`. */
export function useChoropleth(): ChoroplethContextValue {
  const value = React.useContext(ChoroplethContext);
  if (!value) {
    throw new Error(
      "Choropleth parts must be rendered inside ChoroplethChart.",
    );
  }
  return value;
}

/** Read or drive the camera from your own components inside `ChoroplethChart`. */
export function useChoroplethCamera() {
  const { focusFeature, focusPoint, reset, focusedKey, zoomBy, camera } =
    useChoropleth();
  return {
    focusedKey,
    focusFeature,
    focusPoint,
    reset,
    transform: camera,
    zoomBy,
  };
}

/** Where a part draws: behind the tilted map, inside the camera, on screen above it, or as HTML. */
export type ChoroplethLayer = "background" | "camera" | "screen" | "html";

export type ChoroplethPart<P> = React.FC<P> & {
  choroplethLayer?: ChoroplethLayer;
};

export function withChoroplethLayer<P>(
  component: React.FC<P>,
  layer: ChoroplethLayer,
): ChoroplethPart<P> {
  const marked = component as ChoroplethPart<P>;
  marked.choroplethLayer = layer;
  return marked;
}

export function choroplethLayerOf(
  element: React.ReactElement,
): ChoroplethLayer {
  const type = element.type as { choroplethLayer?: ChoroplethLayer };
  return (
    (typeof type === "function" || typeof type === "object"
      ? type?.choroplethLayer
      : undefined) ?? "camera"
  );
}
