"use client";

import { cn } from "@repo/smoothui-utils";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_IN_OUT } from "../../lib/animation";

import { useLightStage } from "../../lib/light-stage";

export type AsciiColorMode = "mono" | "source";

export interface AsciiRenderSource {
  /** URL of the image or video to sample. Must allow cross-origin reads. */
  src: string;
  /** Kind of media behind `src`. */
  type: "image" | "video";
}

export interface AsciiRenderProps {
  /** Description of the media. Exposed to assistive technology. */
  alt: string;
  /** Character ramp ordered dense to sparse. */
  charset?: string;
  /** Extra classes for the wrapper. */
  className?: string;
  /** `mono` paints one theme colour, `source` tints the glyphs with the frame. */
  color?: AsciiColorMode;
  /** Number of character columns sampled across the frame. */
  columns?: number;
  /** Glyph size in pixels. */
  fontSize?: number;
  /** Frames per second for video sources. */
  fps?: number;
  /** Flip the luminance-to-character mapping. */
  invert?: boolean;
  /** Hold the current frame without tearing down the renderer. */
  paused?: boolean;
  /** Render a controlled image through a WebGL phosphor display. */
  phosphor?: boolean;
  /** Control a reversible photo-to-glyph scan. Omit for plain ASCII. */
  revealed?: boolean;
  /** Media descriptor. */
  source: AsciiRenderSource;
}

type RenderStatus = "fallback" | "loading" | "ready";

const DEFAULT_CHARSET = "@%#*+=-:. ";
const DEFAULT_COLUMNS = 80;
const DEFAULT_FONT_SIZE = 10;
const DEFAULT_FPS = 24;
const MIN_COLUMNS = 8;
const MAX_COLUMNS = 240;
const MIN_FPS = 1;
const MAX_FPS = 60;
const CHAR_ASPECT = 0.5;
const CHANNELS = 4;
const MAX_CHANNEL = 255;
const LUMA_R = 0.2126;
const LUMA_G = 0.7152;
const LUMA_B = 0.0722;
const MS_PER_SECOND = 1000;
const NEWLINE = "\n";
const VISIBILITY_MARGIN = "0px 0px 10% 0px";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const buildAscii = (
  data: Uint8ClampedArray,
  columns: number,
  rows: number,
  charset: string,
  invert: boolean,
) => {
  const lastIndex = charset.length - 1;
  const glyphs: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const offset = (y * columns + x) * CHANNELS;
      const luminance =
        (data[offset] * LUMA_R +
          data[offset + 1] * LUMA_G +
          data[offset + 2] * LUMA_B) /
        MAX_CHANNEL;
      const level = invert ? 1 - luminance : luminance;
      glyphs.push(charset[clamp(Math.round(level * lastIndex), 0, lastIndex)]);
    }
    glyphs.push(NEWLINE);
  }
  return glyphs.join("");
};

// The same front masks both the glyph plate and its emissive edge.
function scanPolygon(progress: number, rows: number) {
  const edge: string[] = [];
  for (let i = 0; i < rows; i++) {
    const y = i / rows;
    const wave =
      6 * Math.sin(y * 6 + progress * 5) + 2 * Math.sin(y * 15 - progress * 8);
    const jitter = 4 * Math.sin(i * 217.1);
    const x = (progress * 140 - 20 + wave + jitter).toFixed(2);
    edge.push(`${x}% ${y * 100}%`, `${x}% ${((i + 1) / rows) * 100}%`);
  }
  return `polygon(0 0,${edge.join(",")},0 100%)`;
}

const TextRender = ({
  alt,
  charset = DEFAULT_CHARSET,
  className,
  color = "mono",
  columns = DEFAULT_COLUMNS,
  fontSize = DEFAULT_FONT_SIZE,
  fps = DEFAULT_FPS,
  invert = false,
  paused = false,
  revealed,
  source,
}: AsciiRenderProps) => {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<RenderStatus>("loading");
  const plate = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(revealed === false ? 0 : 1);
  const [isVisible, setIsVisible] = useState(true);

  const { src: sourceSrc, type: sourceType } = source;
  const safeCharset = charset.length > 1 ? charset : DEFAULT_CHARSET;
  const safeColumns = clamp(Math.round(columns), MIN_COLUMNS, MAX_COLUMNS);
  const safeFps = clamp(Math.round(fps), MIN_FPS, MAX_FPS);
  const controlled = revealed !== undefined;
  useEffect(() => {
    const surface = plate.current;
    const glow = light.current;
    if (!(surface && glow && controlled)) {
      return;
    }
    const paint = (value: number) => {
      if (value === 0 || value === 1) {
        surface.style.clipPath = value === 1 ? "none" : "inset(0 100% 0 0)";
        glow.style.opacity = "0";
        return;
      }
      surface.style.clipPath = scanPolygon(value, Math.min(96, safeColumns));
      glow.style.opacity = String(Math.sin(value * Math.PI));
      glow.style.clipPath = scanPolygon(
        value + 0.018,
        Math.min(96, safeColumns),
      );
    };
    const target = revealed ? 1 : 0;
    if (shouldReduceMotion || !isVisible || status !== "ready") {
      progress.set(target);
    }
    paint(progress.get());
    if (progress.get() === target) {
      return;
    }
    const off = progress.on("change", paint);
    const playback = animate(progress, target, {
      duration: 0.4 * Math.abs(target - progress.get()),
      ease: EASE_IN_OUT,
    });
    return () => {
      off();
      playback.stop();
    };
  }, [
    controlled,
    isVisible,
    progress,
    revealed,
    safeColumns,
    shouldReduceMotion,
    status,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { rootMargin: VISIBILITY_MARGIN },
    );
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const pre = preRef.current;
    const media = sourceType === "video" ? videoRef.current : imageRef.current;
    if (!(pre && media && sourceSrc)) {
      return;
    }

    const grid = document.createElement("canvas");
    const context = grid.getContext("2d", { willReadFrequently: true });
    if (!context) {
      setStatus("fallback");
      return;
    }

    const video = sourceType === "video" ? (media as HTMLVideoElement) : null;
    const image = sourceType === "image" ? (media as HTMLImageElement) : null;
    let frame = 0;
    let lastDrawnAt = 0;
    let isCancelled = false;

    const naturalSize = () => {
      if (video) {
        return { height: video.videoHeight, width: video.videoWidth };
      }
      return {
        height: image?.naturalHeight ?? 0,
        width: image?.naturalWidth ?? 0,
      };
    };

    const drawFrame = () => {
      const { height: mediaHeight, width: mediaWidth } = naturalSize();
      if (mediaWidth === 0 || mediaHeight === 0) {
        return false;
      }
      const rows = Math.max(
        1,
        Math.round((safeColumns * mediaHeight * CHAR_ASPECT) / mediaWidth),
      );
      grid.width = safeColumns;
      grid.height = rows;
      context.clearRect(0, 0, safeColumns, rows);
      context.drawImage(media, 0, 0, safeColumns, rows);

      const { data } = context.getImageData(0, 0, safeColumns, rows);
      pre.textContent = buildAscii(
        data,
        safeColumns,
        rows,
        safeCharset,
        invert,
      );
      pre.style.backgroundImage =
        color === "source" ? `url(${grid.toDataURL()})` : "";
      return true;
    };

    const safeDraw = () => {
      try {
        return drawFrame();
      } catch {
        setStatus("fallback");
        return false;
      }
    };

    const tick = (time: number) => {
      if (isCancelled) {
        return;
      }
      const interval = MS_PER_SECOND / safeFps;
      if (time - lastDrawnAt >= interval) {
        lastDrawnAt = time;
        if (!safeDraw()) {
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (isCancelled) {
        return;
      }
      if (!safeDraw()) {
        return;
      }
      setStatus("ready");
      const isStatic = !video || shouldReduceMotion || paused || !isVisible;
      if (isStatic) {
        video?.pause();
        return;
      }
      const playback = video.play();
      playback?.catch(() => {
        setStatus("fallback");
      });
      frame = requestAnimationFrame(tick);
    };

    const handleError = () => {
      if (!isCancelled) {
        setStatus("fallback");
      }
    };

    if (video) {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        start();
      } else {
        video.addEventListener("loadeddata", start, { once: true });
      }
      video.addEventListener("error", handleError);
    } else if (image) {
      if (image.complete) {
        start();
      } else {
        image.addEventListener("load", start, { once: true });
      }
      image.addEventListener("error", handleError);
    }

    return () => {
      isCancelled = true;
      cancelAnimationFrame(frame);
      video?.removeEventListener("loadeddata", start);
      video?.removeEventListener("error", handleError);
      video?.pause();
      image?.removeEventListener("load", start);
      image?.removeEventListener("error", handleError);
      grid.width = 0;
      grid.height = 0;
    };
  }, [
    color,
    invert,
    isVisible,
    paused,
    safeCharset,
    safeColumns,
    safeFps,
    shouldReduceMotion,
    sourceSrc,
    sourceType,
  ]);

  const isFallback = status === "fallback";
  const mediaClassName = cn(
    "h-full w-full object-contain",
    isFallback || controlled
      ? "relative"
      : "pointer-events-none absolute inset-0 opacity-0",
  );

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-background",
        className,
      )}
      ref={containerRef}
    >
      {sourceType === "video" ? (
        <video
          aria-hidden="true"
          className={mediaClassName}
          crossOrigin="anonymous"
          loop
          muted
          playsInline
          preload="auto"
          ref={videoRef}
          src={sourceSrc}
          tabIndex={-1}
        />
      ) : (
        <img
          alt=""
          aria-hidden="true"
          className={mediaClassName}
          crossOrigin="anonymous"
          ref={imageRef}
          src={sourceSrc}
        />
      )}

      {controlled && (
        <div
          ref={light}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-green opacity-0 mix-blend-screen"
        />
      )}
      <div
        ref={plate}
        className={cn(
          controlled &&
            "absolute inset-0 bg-inherit [container-type:inline-size]",
          controlled && status !== "ready" && "invisible",
        )}
      >
        <pre
          aria-hidden="true"
          className={cn(
            "m-0 select-none whitespace-pre font-mono",
            color === "mono" ? "text-foreground" : "text-transparent",
            isFallback ? "hidden" : "block",
          )}
          ref={preRef}
          style={{
            backgroundClip: color === "source" ? "text" : undefined,
            backgroundSize: "100% 100%",
            fontSize: controlled
              ? `calc(100cqw / ${safeColumns} / 0.602)`
              : fontSize,
            imageRendering: "pixelated",
            lineHeight: controlled ? 1.204 : 1,
            WebkitBackgroundClip: color === "source" ? "text" : undefined,
          }}
        />
      </div>
      <span className="sr-only">{alt}</span>
    </div>
  );
};

const phosphorShader = `
uniform sampler2D photo0;
uniform sampler2D photo1;
vec3 paint(vec2 uv){
 vec2 dim=vec2(textureSize(photo0,0));
 float ratio=size.x*dim.y/(size.y*dim.x);
 vec2 crop=min(vec2(1.),vec2(ratio,1./ratio));
 vec2 grid=vec2(detail,round(detail*size.y/size.x*.57));
 grid.y=max(1.,grid.y);
 vec2 id=floor(uv*grid);
 vec2 center=(id+.5)/grid;
 float delay=.19*sin(center.y*3.1)+.09*hash(vec2(id.y,6.));
 float front=amount*1.52-.12-center.x-delay;
 float heat=exp(-abs(front)*23.)*sin(amount*3.14159);
 vec2 shift=vec2(heat*(hash(vec2(id.y,1.))-.37)*.13,0.);
 vec2 q=(uv-.5+shift)*crop+.5;
 vec3 photo=texture(photo0,q).rgb;
 photo.r=texture(photo0,q+shift*.5).r;
 vec3 sampleColor=texture(photo0,(center-.5)*crop+.5).rgb;
 float luma=smoothstep(.04,.92,dot(sampleColor,vec3(.2126,.7152,.0722)));
 float count=float(textureSize(photo1,0).x)/24.;
 float idx=round(mix(inverted?1.-luma:luma,hash(id+floor(amount*28.)),heat)*(count-1.));
 vec2 local=fract(uv*grid);
 float glyph=texture(photo1,vec2((idx+local.x)/count,local.y)).a;
 vec3 ink=original?sampleColor:mix(vec3(.016,.44,.32),vec3(.72,1.,.73),luma);
 float halo=exp(-length((uv-.5-pointer)*vec2(size.x/size.y,1.))*6.);
 vec3 crt=vec3(.004,.033,.026)+ink*(glyph*(1.15+halo)+.19*luma+.12*halo);
 return mix(photo,crt,step(0.,front))+vec3(.26,1.,.48)*heat*(glyph+.67);
}`;

function Phosphor({
  source,
  alt,
  charset = DEFAULT_CHARSET,
  columns = DEFAULT_COLUMNS,
  className,
  invert = false,
  color = "mono",
  revealed,
  paused = false,
}: AsciiRenderProps) {
  const reduced = useReducedMotion();
  const [atlas, setAtlas] = useState("");
  useEffect(() => {
    const chars = Array.from(
      charset.length > 1 ? charset : DEFAULT_CHARSET,
    ).slice(0, 128);
    const strip = document.createElement("canvas");
    strip.width = 24 * chars.length;
    strip.height = 40;
    const ctx = strip.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.font = "bold 38px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    chars.forEach((char, i) => {
      ctx.fillText(char, i * 24 + 12, 20, 24);
    });
    setAtlas(strip.toDataURL());
  }, [charset]);
  const canvas = useLightStage(
    `const bool original=${color === "source"}, inverted=${invert};\n${phosphorShader}`,
    {
      amount: revealed ? 1 : 0,
      detail: clamp(Math.round(columns), MIN_COLUMNS, MAX_COLUMNS),
      grain: 0.11,
      interactive: true,
      paused,
      reduced: Boolean(reduced),
      speed: 0,
      sweep: true,
    },
    source.src,
    atlas,
  );
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <img alt={alt} src={source.src} className="size-full object-cover" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {Boolean(atlas) && (
          <canvas ref={canvas} className="size-full opacity-0" />
        )}
      </div>
    </div>
  );
}

export default function AsciiRender(props: AsciiRenderProps) {
  return props.phosphor &&
    props.source.type === "image" &&
    props.revealed !== undefined ? (
    <Phosphor {...props} />
  ) : (
    <TextRender {...props} />
  );
}
