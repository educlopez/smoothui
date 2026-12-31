"use client";

import { cn } from "@repo/smoothui-utils";
import {
  SliderControl as SliderPrimitiveControl,
  SliderIndicator as SliderPrimitiveIndicator,
  Slider as SliderPrimitiveRoot,
  SliderThumb as SliderPrimitiveThumb,
  SliderTrack as SliderPrimitiveTrack,
} from "@ui-sdk/react/slider";
import type { ComponentProps } from "react";

export type SliderRootProps = ComponentProps<typeof SliderPrimitiveRoot> & {
  className?: string;
};

export type SliderControlProps = ComponentProps<
  typeof SliderPrimitiveControl
> & {
  className?: string;
};

export type SliderTrackProps = ComponentProps<typeof SliderPrimitiveTrack> & {
  className?: string;
};

export type SliderIndicatorProps = ComponentProps<
  typeof SliderPrimitiveIndicator
> & {
  className?: string;
};

export type SliderThumbProps = ComponentProps<typeof SliderPrimitiveThumb> & {
  className?: string;
};

/** Convenience single-thumb slider props */
export interface SliderProps {
  "aria-label"?: string;
  className?: string;
  defaultValue?: number;
  disabled?: boolean;
  max?: number;
  min?: number;
  onValueChange?: (value: number) => void;
  step?: number;
  value?: number;
}

/**
 * SmoothUI Slider — UI SDK edition.
 * Compound parts + thin convenience default for single value.
 */
const SliderRoot = ({ className, ...props }: SliderRootProps) => (
  <SliderPrimitiveRoot
    className={cn(
      // Group dims fill/thumb when disabled — avoid root opacity on a faint track
      "group/slider relative flex w-full touch-none select-none items-center",
      "data-disabled:cursor-not-allowed",
      className,
    )}
    data-slot="slider"
    {...props}
  />
);

const SliderControl = ({ className, ...props }: SliderControlProps) => (
  <SliderPrimitiveControl
    className={cn("relative flex w-full items-center py-2.5", className)}
    data-slot="slider-control"
    {...props}
  />
);

const SliderTrack = ({ className, ...props }: SliderTrackProps) => (
  <SliderPrimitiveTrack
    className={cn(
      // Track must read on transparent dark stages — `input` (15% fg) vanishes;
      // Prefer a stronger fg tint so empty track stays visible on frame-box.
      "relative h-1.5 w-full grow rounded-full bg-foreground/40 group-data-disabled/slider:bg-muted-foreground/55",
      className,
    )}
    data-slot="slider-track"
    {...props}
  />
);

const SliderIndicator = ({ className, ...props }: SliderIndicatorProps) => (
  <SliderPrimitiveIndicator
    className={cn(
      "h-full rounded-full bg-brand group-data-disabled/slider:bg-muted-foreground",
      className,
    )}
    data-slot="slider-indicator"
    {...props}
  />
);

const SliderThumb = ({ className, ...props }: SliderThumbProps) => (
  <SliderPrimitiveThumb
    className={cn(
      "focus-ring focus-ring-within block size-4 rounded-full border-2 border-brand bg-thumb shadow-sm outline-none data-disabled:pointer-events-none group-data-disabled/slider:border-muted-foreground group-data-disabled/slider:bg-muted-foreground",
      className,
    )}
    data-slot="slider-thumb"
    {...props}
  />
);

/** Thin convenience: single-value slider with Track + Indicator + Thumb. */
const Slider = ({
  "aria-label": ariaLabel,
  className,
  defaultValue = 50,
  disabled,
  max = 100,
  min = 0,
  onValueChange,
  step = 1,
  value,
}: SliderProps) => (
  <SliderRoot
    className={className}
    defaultValue={defaultValue}
    disabled={disabled}
    max={max}
    min={min}
    onValueChange={(next) => {
      if (typeof next === "number") {
        onValueChange?.(next);
      }
    }}
    step={step}
    value={value}
  >
    <SliderControl>
      <SliderTrack>
        <SliderIndicator />
        <SliderThumb aria-label={ariaLabel ?? "Value"} />
      </SliderTrack>
    </SliderControl>
  </SliderRoot>
);

export { SliderControl, SliderIndicator, SliderRoot, SliderThumb, SliderTrack };

export default Slider;
