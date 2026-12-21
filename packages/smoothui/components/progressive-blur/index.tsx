"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useState,
} from "react";
import { EDGES, NO_EDGES, readScrollEdges } from "./scroll-edges";

/** Where the blur ramps *towards*. `radial` ramps outward from the centre. */
export type ProgressiveBlurDirection =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "radial"
  | "auto";

export interface ProgressiveBlurProps {
  /** Peak blur radius in pixels, reached by the last layer. */
  blur?: number;
  /**
   * Optional content rendered above the blur stack. Unlike the stack itself it
   * stays interactive and visible to assistive technologies.
   */
  children?: ReactNode;
  className?: string;
  direction?: ProgressiveBlurDirection;
  /** Percentage of the surface at the blur edge (or outer radius). */
  extent?: number;
  /** Fade the stack in on mount. Ignored when reduced motion is preferred. */
  fadeIn?: boolean;
  /** Opacity applied to every layer, `0` to `1`. Lower means a softer veil. */
  intensity?: number;
  /** Number of stacked layers. More layers means a smoother ramp. */
  layers?: number;
  /** Show the blur only where this element has remaining scroll. Use direction="auto" to track all four edges. */
  scrollRef?: RefObject<HTMLElement | null>;
}

const DEFAULT_LAYERS = 6;
const DEFAULT_BLUR = 24;
const DEFAULT_INTENSITY = 1;
const MIN_LAYERS = 2;
const MAX_LAYERS = 12;
const FULL_PERCENT = 100;
const TRANSPARENT = "rgba(0, 0, 0, 0)";
const OPAQUE = "rgb(0, 0, 0)";

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const buildMask = (
  direction: Exclude<ProgressiveBlurDirection, "auto">,
  index: number,
  layers: number,
  extent: number,
) => {
  const step = extent / layers;
  const start = FULL_PERCENT - extent + index * step;
  const peak = start + step;
  const end = Math.min(FULL_PERCENT, start + step * 3);
  const stops =
    index === layers - 1
      ? `${TRANSPARENT} ${start}%, ${OPAQUE} 100%`
      : `${TRANSPARENT} ${start}%, ${OPAQUE} ${peak}%, ${TRANSPARENT} ${end}%`;

  if (direction === "radial") {
    return `radial-gradient(circle at center, ${stops})`;
  }
  return `linear-gradient(to ${direction}, ${stops})`;
};

const ProgressiveBlur = ({
  blur = DEFAULT_BLUR,
  children,
  className,
  direction = "bottom",
  extent = 100,
  fadeIn = true,
  intensity = DEFAULT_INTENSITY,
  layers = DEFAULT_LAYERS,
  scrollRef,
}: ProgressiveBlurProps) => {
  const [edges, setEdges] = useState(NO_EDGES);
  useLayoutEffect(() => {
    const node = scrollRef?.current;
    if (!node) {
      return;
    }

    const measure = () => {
      const next = readScrollEdges(
        node,
        getComputedStyle(node).direction === "rtl",
      );
      setEdges((current) =>
        EDGES.every((edge) => next[edge] === current[edge]) ? current : next,
      );
    };
    const resize = new ResizeObserver(measure);
    const observeContent = () => {
      resize.disconnect();
      resize.observe(node);
      for (const child of node.children) {
        resize.observe(child);
      }
      measure();
    };
    const mutation = new MutationObserver(observeContent);
    mutation.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    node.addEventListener("scroll", measure, { passive: true });
    observeContent();
    return () => {
      mutation.disconnect();
      resize.disconnect();
      node.removeEventListener("scroll", measure);
    };
  }, [scrollRef]);

  const layerCount = Math.max(
    MIN_LAYERS,
    Math.min(
      MAX_LAYERS,
      Math.round(Number.isFinite(layers) ? layers : DEFAULT_LAYERS),
    ),
  );
  const opacity = clamp01(
    Number.isFinite(intensity) ? intensity : DEFAULT_INTENSITY,
  );
  const band = Math.max(
    0,
    Math.min(100, Number.isFinite(extent) ? extent : 100),
  );
  const radius = Math.max(0, Number.isFinite(blur) ? blur : DEFAULT_BLUR);

  const layerIds = Array.from(
    { length: layerCount },
    (_, index) => `layer-${index.toString()}`,
  );
  const sides = direction === "auto" ? EDGES : [direction];

  return (
    <div className={cn("pointer-events-none absolute inset-0", className)}>
      {radius > 0 &&
        opacity > 0 &&
        band > 0 &&
        sides.map((side) => {
          const strength = scrollRef && side !== "radial" ? edges[side] : 1;
          if (strength === 0 || (!scrollRef && direction === "auto")) {
            return null;
          }
          return (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0",
                fadeIn &&
                  !scrollRef &&
                  "motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-250",
              )}
              data-progressive-blur-edge={side}
              key={side}
            >
              {layerIds.map((layerId, index) => {
                const layerBlur = radius / 2 ** (layerCount - 1 - index);
                const mask = buildMask(side, index, layerCount, band);
                const style: CSSProperties = {
                  backdropFilter: `blur(${layerBlur}px)`,
                  inset: 0,
                  maskImage: mask,
                  opacity: opacity * strength,
                  position: "absolute",
                  WebkitBackdropFilter: `blur(${layerBlur}px)`,
                  WebkitMaskImage: mask,
                  zIndex: index,
                };
                return <div key={layerId} style={style} />;
              })}
            </div>
          );
        })}

      {children ? (
        <div className="pointer-events-auto relative z-10 h-full w-full">
          {children}
        </div>
      ) : null}
    </div>
  );
};

export default ProgressiveBlur;
