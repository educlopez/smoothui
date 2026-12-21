"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useLightStage } from "../../lib/light-stage";
export type DitherAlgorithm =
  | "screen"
  | "bayer"
  | "atkinson"
  | "floyd-steinberg"
  | "threshold";

export interface DitherImageProps {
  /** Dithering kernel used to quantise the image. */
  algorithm?: DitherAlgorithm;
  /** Alternative text. Always required — it is the accessible name of the result. */
  alt: string;
  /** Extra classes for the wrapper. */
  className?: string;
  /** Percentage of the photo covered from the left. Overrides progressive. */
  coverage?: number;
  /** Rendered height in CSS pixels. */
  height?: number;
  /** Number of tones in the ramp, clamped to `2`–`8`. */
  levels?: number;
  /** Optional colour ramp, dark to light. Overrides source colour in CPU modes. */
  palette?: string[];
  /** Size of one dithered block in CSS pixels. */
  pixelSize?: number;
  /** Wipe the dithered pass in when the image scrolls into view. */
  progressive?: boolean;
  /** Preserve hues. Defaults to true unless a fixed number of tones is requested. */
  sourceColor?: boolean;
  /** Image URL. Must allow cross-origin reads to be dithered. */
  src: string;
  /** Rendered width in CSS pixels. */
  width?: number;
}

type Rgb = [number, number, number];
type RenderStatus = "fallback" | "loading" | "ready";

const DEFAULT_WIDTH = 480;
const DEFAULT_HEIGHT = 320;
const DEFAULT_PIXEL_SIZE = 4;
const DEFAULT_LEVELS = 2;
const MIN_LEVELS = 2;
const MAX_LEVELS = 8;
const MIN_PIXEL_SIZE = 1;
const MAX_DPR = 2;
const CHANNELS = 4;
const MAX_CHANNEL = 255;
const BAYER_SIZE = 8;
const BAYER_DIVISOR = BAYER_SIZE * BAYER_SIZE;
const LUMA_R = 0.2126;
const LUMA_G = 0.7152;
const LUMA_B = 0.0722;
const REVEAL_DURATION_S = 0.6;
const REVEAL_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];
const REVEAL_MARGIN = "0px 0px -10% 0px";
const HIDDEN_CLIP = "inset(0% 0% 100% 0%)";
const VISIBLE_CLIP = "inset(0% 0% 0% 0%)";
const FALLBACK_DARK = "black";
const FALLBACK_LIGHT = "white";

const BAYER_MATRIX = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
];

const FLOYD_STEINBERG_KERNEL = [
  { dx: 1, dy: 0, weight: 7 / 16 },
  { dx: -1, dy: 1, weight: 3 / 16 },
  { dx: 0, dy: 1, weight: 5 / 16 },
  { dx: 1, dy: 1, weight: 1 / 16 },
];

const ATKINSON_WEIGHT = 1 / 8;
const ATKINSON_KERNEL = [
  { dx: 1, dy: 0, weight: ATKINSON_WEIGHT },
  { dx: 2, dy: 0, weight: ATKINSON_WEIGHT },
  { dx: -1, dy: 1, weight: ATKINSON_WEIGHT },
  { dx: 0, dy: 1, weight: ATKINSON_WEIGHT },
  { dx: 1, dy: 1, weight: ATKINSON_WEIGHT },
  { dx: 0, dy: 2, weight: ATKINSON_WEIGHT },
];

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const luminanceOf = ([r, g, b]: Rgb) =>
  (r * LUMA_R + g * LUMA_G + b * LUMA_B) / MAX_CHANNEL;

const readCssColor = (
  scratch: CanvasRenderingContext2D,
  value: string,
): Rgb => {
  scratch.clearRect(0, 0, 1, 1);
  scratch.fillStyle = value;
  scratch.fillRect(0, 0, 1, 1);
  const { data } = scratch.getImageData(0, 0, 1, 1);
  return [data[0], data[1], data[2]];
};

const readThemeStops = (
  scratch: CanvasRenderingContext2D,
  element: HTMLElement,
): Rgb[] => {
  const styles = getComputedStyle(element);
  const foreground =
    styles.getPropertyValue("--color-foreground").trim() || FALLBACK_DARK;
  const background =
    styles.getPropertyValue("--color-background").trim() || FALLBACK_LIGHT;
  const first = readCssColor(scratch, foreground);
  const second = readCssColor(scratch, background);
  return luminanceOf(first) <= luminanceOf(second)
    ? [first, second]
    : [second, first];
};

const buildRamp = (stops: Rgb[], levels: number): Rgb[] => {
  if (stops.length === 1) {
    return Array.from({ length: levels }, () => stops[0]);
  }
  const lastStop = stops.length - 1;
  const lastLevel = levels - 1;
  return Array.from({ length: levels }, (_unused, index) => {
    const position = (index / lastLevel) * lastStop;
    const lower = Math.floor(position);
    const upper = Math.min(lastStop, lower + 1);
    const mix = position - lower;
    const from = stops[lower];
    const to = stops[upper];
    return [
      Math.round(from[0] + (to[0] - from[0]) * mix),
      Math.round(from[1] + (to[1] - from[1]) * mix),
      Math.round(from[2] + (to[2] - from[2]) * mix),
    ] as Rgb;
  });
};

const readLuminance = (data: Uint8ClampedArray) => {
  const values = new Float32Array(data.length / CHANNELS);
  for (let index = 0; index < values.length; index++) {
    const offset = index * CHANNELS;
    values[index] =
      (data[offset] * LUMA_R +
        data[offset + 1] * LUMA_G +
        data[offset + 2] * LUMA_B) /
      MAX_CHANNEL;
  }
  return values;
};

const diffuse = (
  values: Float32Array,
  gridWidth: number,
  gridHeight: number,
  levels: number,
  kernel: { dx: number; dy: number; weight: number }[],
) => {
  const steps = levels - 1;
  const quantised = new Uint8Array(values.length);
  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      const index = y * gridWidth + x;
      const original = values[index];
      const level = clamp(Math.round(original * steps), 0, steps);
      quantised[index] = level;
      const error = original - level / steps;
      for (const tap of kernel) {
        const nx = x + tap.dx;
        const ny = y + tap.dy;
        if (nx < 0 || nx >= gridWidth || ny >= gridHeight) {
          continue;
        }
        values[ny * gridWidth + nx] += error * tap.weight;
      }
    }
  }
  return quantised;
};

const quantiseOrdered = (
  values: Float32Array,
  gridWidth: number,
  levels: number,
  ordered: boolean,
) => {
  const steps = levels - 1;
  const quantised = new Uint8Array(values.length);
  for (let index = 0; index < values.length; index++) {
    let value = values[index];
    if (ordered) {
      const x = index % gridWidth;
      const y = Math.floor(index / gridWidth);
      const cell =
        BAYER_MATRIX[(y % BAYER_SIZE) * BAYER_SIZE + (x % BAYER_SIZE)];
      value += ((cell + 0.5) / BAYER_DIVISOR - 0.5) / steps;
    }
    quantised[index] = clamp(Math.round(value * steps), 0, steps);
  }
  return quantised;
};

const applyRamp = (
  data: Uint8ClampedArray,
  quantised: Uint8Array,
  ramp: Rgb[],
) => {
  for (let index = 0; index < quantised.length; index++) {
    const offset = index * CHANNELS;
    const tone = ramp[quantised[index]];
    data[offset] = tone[0];
    data[offset + 1] = tone[1];
    data[offset + 2] = tone[2];
  }
};

const RasterImage = ({
  coverage,
  algorithm = "bayer",
  alt,
  className,
  height = DEFAULT_HEIGHT,
  levels = DEFAULT_LEVELS,
  palette,
  sourceColor = false,
  pixelSize = DEFAULT_PIXEL_SIZE,
  progressive = false,
  src,
  width = DEFAULT_WIDTH,
}: DitherImageProps) => {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<RenderStatus>("loading");
  const [source, setSource] = useState<{
    src: string;
    image: HTMLImageElement;
  }>();
  const [isRevealed, setIsRevealed] = useState(false);

  const paletteKey = palette?.join("|") ?? "";
  const resolvedPalette = useMemo(
    () => (paletteKey ? paletteKey.split("|") : undefined),
    [paletteKey],
  );

  const safeLevels = clamp(Math.round(levels), MIN_LEVELS, MAX_LEVELS);
  const safePixelSize = Math.max(MIN_PIXEL_SIZE, Math.round(pixelSize));

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, []);

  // Loading and raster settings have independent lifecycles. Changing the
  // pixel size or ink does not reload the same source or clear the last frame.
  useEffect(() => {
    const image = new Image();
    let active = true;
    setStatus("loading");
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      if (active) {
        setSource({ image, src });
      }
    };
    image.onerror = () => {
      if (active) {
        setStatus("fallback");
      }
    };
    image.src = src;
    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!(canvas && container && source?.src === src)) {
      return;
    }

    const context = canvas.getContext("2d", { willReadFrequently: true });
    const scratchCanvas = document.createElement("canvas");
    scratchCanvas.width = 1;
    scratchCanvas.height = 1;
    const scratch = scratchCanvas.getContext("2d", {
      willReadFrequently: true,
    });
    const grid = document.createElement("canvas");
    const gridContext = grid.getContext("2d", { willReadFrequently: true });

    if (!(context && scratch && gridContext)) {
      setStatus("fallback");
      return;
    }

    const { image } = source;

    const render = () => {
      const pixelBudget = 1_000_000;
      const scaleToBudget = Math.min(
        1,
        Math.sqrt(
          pixelBudget / Math.max(1, (width * height) / safePixelSize ** 2),
        ),
      );
      const gridWidth = Math.max(
        1,
        Math.round((width * scaleToBudget) / safePixelSize),
      );
      const gridHeight = Math.max(
        1,
        Math.round((height * scaleToBudget) / safePixelSize),
      );
      grid.width = gridWidth;
      grid.height = gridHeight;
      gridContext.clearRect(0, 0, gridWidth, gridHeight);
      // Sample the very same object-cover crop as the underlying photograph.
      const scale = Math.max(
        width / image.naturalWidth,
        height / image.naturalHeight,
      );
      const sw = width / scale;
      const sh = height / scale;
      gridContext.drawImage(
        image,
        (image.naturalWidth - sw) / 2,
        (image.naturalHeight - sh) / 2,
        sw,
        sh,
        0,
        0,
        gridWidth,
        gridHeight,
      );

      const frame = gridContext.getImageData(0, 0, gridWidth, gridHeight);
      const values = readLuminance(frame.data);
      const sourceValues =
        sourceColor &&
        !resolvedPalette &&
        (algorithm === "floyd-steinberg" || algorithm === "atkinson")
          ? values.slice()
          : values;
      let quantised: Uint8Array;
      if (algorithm === "floyd-steinberg") {
        quantised = diffuse(
          values,
          gridWidth,
          gridHeight,
          safeLevels,
          FLOYD_STEINBERG_KERNEL,
        );
      } else if (algorithm === "atkinson") {
        quantised = diffuse(
          values,
          gridWidth,
          gridHeight,
          safeLevels,
          ATKINSON_KERNEL,
        );
      } else {
        quantised = quantiseOrdered(
          values,
          gridWidth,
          safeLevels,
          algorithm === "bayer",
        );
      }

      const stops = resolvedPalette
        ? resolvedPalette.map((entry) => readCssColor(scratch, entry))
        : readThemeStops(scratch, container);
      if (sourceColor && !resolvedPalette) {
        for (let i = 0; i < quantised.length; i++) {
          const delta =
            (quantised[i] / (safeLevels - 1) - sourceValues[i]) * 0.66;
          for (let j = 0; j < 3; j++) {
            const offset = i * CHANNELS + j;
            const channel = frame.data[offset];
            frame.data[offset] =
              channel + delta * (delta < 0 ? channel : MAX_CHANNEL - channel);
          }
        }
      } else {
        applyRamp(frame.data, quantised, buildRamp(stops, safeLevels));
      }
      gridContext.putImageData(frame, 0, 0);

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.max(1, Math.min(4096, Math.round(width * dpr)));
      canvas.height = Math.max(1, Math.min(4096, Math.round(height * dpr)));
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(grid, 0, 0, canvas.width, canvas.height);
      setStatus("ready");
    };

    const frameId = requestAnimationFrame(() => {
      try {
        render();
      } catch {
        setStatus("fallback");
      }
    });

    return () => {
      cancelAnimationFrame(frameId);
      grid.width = 0;
      grid.height = 0;
      scratchCanvas.width = 0;
      scratchCanvas.height = 0;
    };
  }, [
    algorithm,
    height,
    resolvedPalette,
    safeLevels,
    safePixelSize,
    source,
    sourceColor,
    src,
    width,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    if (!progressive || shouldReduceMotion) {
      setIsRevealed(true);
      return;
    }
    if (!(container && typeof IntersectionObserver !== "undefined")) {
      setIsRevealed(true);
      return;
    }
    setIsRevealed(false);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsRevealed(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: REVEAL_MARGIN },
    );
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [progressive, shouldReduceMotion]);

  const isDithered = status === "ready" && source?.src === src;
  const animatesReveal =
    coverage === undefined && progressive && !shouldReduceMotion;
  const progressiveClip =
    animatesReveal && !isRevealed ? HIDDEN_CLIP : VISIBLE_CLIP;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-background",
        className,
      )}
      ref={containerRef}
      style={{ height, width }}
    >
      <img
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        height={height}
        src={src}
        width={width}
      />
      <motion.canvas
        animate={{
          clipPath:
            coverage === undefined
              ? progressiveClip
              : `inset(0% ${100 - clamp(coverage, 0, 100)}% 0% 0%)`,
          opacity: isDithered ? 1 : 0,
        }}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        initial={false}
        ref={canvasRef}
        style={{ imageRendering: "pixelated" }}
        transition={
          shouldReduceMotion || coverage !== undefined
            ? { duration: 0 }
            : { duration: REVEAL_DURATION_S, ease: REVEAL_EASE }
        }
      />
    </div>
  );
};

// Opposite dot polarities in shadows and highlights preserve local hue.
const printShader = `
uniform sampler2D photo0;
vec3 paint(vec2 uv){
 vec2 dim=vec2(textureSize(photo0,0));
 float ratio=size.x*dim.y/(size.y*dim.x);
 vec2 crop=min(vec2(1.),vec2(ratio,1./ratio));
 vec2 q=(uv-.5)*crop+.5;
 vec3 photo=texture(photo0,q).rgb;
 float v=dot(photo,vec3(.21,.72,.07));
 vec2 p=gl_FragCoord.xy/max(2.,detail*2.);
 vec2 f=fract(mat2(.866,.5,-.5,.866)*p)-.5;
 float coverage=min(v,1.-v);
 float radius=sqrt(coverage/3.14159);
 float aa=min(.1,.45*fwidth(length(f)));
 float dotInk=1.-smoothstep(radius-aa,radius+aa,length(f));
 float tone=v<.5?dotInk:1.-dotInk;
 // Neutral light or shadow, never replace chroma with a fixed ink.
 vec3 printColor=photo+(tone-v)*.87*min(photo/max(.001,v),(1.-photo)/max(.001,1.-v));
 float edge=amount-uv.x;
 float mixInk=step(0.,edge+.045*(hash(floor(p))-.5)*sin(amount*3.14159));
 return mix(photo,printColor,mixInk);
}`;
function ScreenPrint({
  src,
  alt,
  coverage = 100,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  pixelSize = 3,
  className,
}: DitherImageProps) {
  const reduced = useReducedMotion();
  const canvas = useLightStage(
    printShader,
    {
      amount: clamp(coverage, 0, 100) / 100,
      detail: clamp(pixelSize, 1, 16),
      grain: 0,
      interactive: false,
      paused: false,
      reduced: Boolean(reduced),
      speed: 0,
    },
    src,
  );
  return (
    <div
      className={cn("relative isolate overflow-hidden rounded-xl", className)}
      style={{ height, width }}
    >
      <img
        alt={alt}
        src={src}
        className="absolute inset-0 size-full object-cover"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <canvas ref={canvas} className="size-full opacity-0" />
      </div>
    </div>
  );
}
export default function DitherImage(props: DitherImageProps) {
  return props.algorithm === "screen" ? (
    <ScreenPrint {...props} />
  ) : (
    <RasterImage
      {...props}
      sourceColor={props.sourceColor ?? props.levels === undefined}
    />
  );
}
