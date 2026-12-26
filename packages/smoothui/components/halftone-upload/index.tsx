"use client";
import { cn } from "@repo/smoothui-utils";
import { Check, ImageUp, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type DragEvent, useEffect, useRef, useState } from "react";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SIDE = 320;
const ROWS = 200;
const DOT_SIZES = [13, 7, 3];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function paintDots(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  unit: number,
) {
  const ctx = canvas.getContext("2d");
  const source = canvas.ownerDocument.createElement("canvas");
  const sampler = source.getContext("2d", { willReadFrequently: true });
  if (!(ctx && sampler && photo.naturalWidth)) {
    return false;
  }
  canvas.width = SIDE;
  canvas.height = ROWS;
  const columns = Math.ceil(SIDE / unit);
  const rows = Math.ceil(ROWS / unit);
  source.width = columns;
  source.height = rows;
  const scale = Math.max(
    columns / photo.naturalWidth,
    rows / photo.naturalHeight,
  );
  const w = photo.naturalWidth * scale;
  const h = photo.naturalHeight * scale;
  sampler.drawImage(photo, (columns - w) / 2, (rows - h) / 2, w, h);
  let sample: Uint8ClampedArray;
  try {
    sample = sampler.getImageData(0, 0, columns, rows).data;
  } catch {
    return false;
  }
  ctx.fillStyle = getComputedStyle(canvas).color;
  const stepX = SIDE / columns;
  const stepY = ROWS / rows;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const i = (y * columns + x) * 4;
      const luma =
        (sample[i] * 0.2126 + sample[i + 1] * 0.7152 + sample[i + 2] * 0.0722) /
        255;
      const threshold = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      if ((1 - luma) * (sample[i + 3] / 255) > threshold) {
        ctx.fillRect(x * stepX, y * stepY, stepX + 0.1, stepY + 0.1);
      }
    }
  }
  return true;
}

export interface HalftoneUploadProps {
  className?: string;
  error?: string;
  onClear?: () => void;
  /** A file chosen through the drop area or the system picker. */
  onFile: (file: File) => void;
  /** Image URL for the transferable item, including local blob URLs. */
  preview?: { name: string; src: string };
  /** The caller's transfer progress from 0 to 1. */
  progress?: number;
}

export default function HalftoneUpload({
  className,
  error,
  onClear,
  onFile,
  preview,
  progress = 0,
}: HalftoneUploadProps) {
  const media = useRef<HTMLImageElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const browse = useRef<HTMLButtonElement>(null);
  const dragPattern = useRef<HTMLSpanElement>(null);
  const returnFocus = useRef(false);
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const [sampled, setSampled] = useState("");
  const reduced = useReducedMotion();
  const amount = clamp(Number.isFinite(progress) ? progress : 0);
  const complete = amount === 1;
  const src = preview?.src;
  useEffect(() => {
    if (!src && returnFocus.current) {
      returnFocus.current = false;
      browse.current?.focus();
    }
  }, [src]);
  useEffect(() => {
    const photograph = media.current;
    const stack = dots.current;
    if (!(photograph && stack && src) || reduced) {
      return;
    }
    const draw = () => {
      const layers = Array.from(stack.querySelectorAll("canvas"));
      if (
        layers.every((canvas, index) =>
          paintDots(canvas, photograph, DOT_SIZES[index]),
        )
      ) {
        setSampled(src);
      }
    };
    photograph.addEventListener("load", draw);
    if (photograph.complete) {
      draw();
    }
    return () => photograph.removeEventListener("load", draw);
  }, [reduced, src]);

  const choose = (file?: File) => {
    if (file) {
      onFile(file);
    }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    depth.current = 0;
    setOver(false);
    choose(event.dataTransfer.files[0]);
  };
  const photoMix =
    complete || reduced || sampled !== src ? 1 : clamp((amount - 0.48) / 0.46);
  const firstBlend = clamp((amount - 0.16) / 0.15);
  const secondBlend = clamp((amount - 0.4) / 0.2);
  const dotMix = [1 - firstBlend, firstBlend * (1 - secondBlend), secondBlend];
  const scan = photoMix * 116 - 8;
  const top = `${scan - 8}%`;
  const bottom = `${scan + 8}%`;

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Drag and drop supplements the accessible file picker inside.
    // biome-ignore lint/a11y/noStaticElementInteractions: The drop surface does not replace the labeled native file input.
    <section
      className={cn(
        "relative w-full overflow-hidden rounded-3xl border border-border bg-card p-2 text-foreground shadow-sm",
        className,
      )}
      onDragEnter={(event) => {
        event.preventDefault();
        if (event.dataTransfer.types.includes("Files")) {
          depth.current += 1;
          setOver(true);
        }
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        setOver(depth.current > 0);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }
        event.dataTransfer.dropEffect = "copy";
        const pattern = dragPattern.current;
        if (pattern) {
          const box = pattern.getBoundingClientRect();
          pattern.style.setProperty(
            "--drag-x",
            `${event.clientX - box.left}px`,
          );
          pattern.style.setProperty("--drag-y", `${event.clientY - box.top}px`);
        }
      }}
      onDrop={drop}
    >
      <input
        accept="image/*"
        hidden
        onChange={(event) => {
          choose(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
        ref={picker}
        type="file"
      />
      {preview ? (
        <>
          <div className="relative aspect-[8/5] overflow-hidden rounded-2xl bg-muted">
            <img
              alt={preview.name}
              className="absolute inset-0 size-full object-cover motion-safe:transition-opacity"
              ref={media}
              src={preview.src}
              style={{
                maskImage:
                  photoMix === 1
                    ? undefined
                    : `linear-gradient(black ${top}, transparent ${bottom})`,
                opacity: photoMix > 0 ? 1 : 0,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 motion-safe:transition-opacity"
              ref={dots}
              style={{
                maskImage:
                  photoMix === 0
                    ? undefined
                    : `linear-gradient(transparent ${top}, black ${bottom})`,
                opacity: photoMix < 1 ? 1 : 0,
              }}
            >
              {DOT_SIZES.map((size, index) => (
                <canvas
                  className="absolute inset-0 size-full"
                  key={size}
                  style={{ opacity: dotMix[index] }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 px-2 pt-2">
            <div className="min-w-0">
              <p className="truncate font-medium text-sm">{preview.name}</p>
              <p
                className="flex items-center gap-1 text-muted-foreground text-xs"
                aria-hidden="true"
              >
                {complete ? (
                  <>
                    <Check aria-hidden="true" size={13} /> Uploaded
                  </>
                ) : (
                  `${Math.round(amount * 100)}% uploaded`
                )}
              </p>
              <span className="sr-only" role="status">
                {complete ? "Uploaded" : "Uploading image"}
              </span>
            </div>
            {complete && Boolean(onClear) && (
              <button
                aria-label="Remove image"
                className="focus-ring state-transition grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted"
                onClick={(event) => {
                  returnFocus.current =
                    event.currentTarget === document.activeElement;
                  onClear?.();
                }}
                type="button"
              >
                <X aria-hidden="true" size={17} />
              </button>
            )}
          </div>
          <progress
            aria-label="Upload progress"
            className="sr-only"
            max={1}
            value={amount}
          />
          <div
            aria-hidden="true"
            className="mx-2 my-2 h-1 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full origin-left rounded-full bg-foreground/75 motion-safe:transition-transform"
              style={{ transform: `scaleX(${amount})` }}
            />
          </div>
        </>
      ) : (
        <button
          data-halftone-drop=""
          className={cn(
            "focus-ring relative isolate grid aspect-[8/5] w-full place-content-center justify-items-center gap-2 overflow-hidden rounded-2xl border border-border border-dashed bg-muted/50 px-4 text-center outline-none focus-visible:ring-inset",
            over && "border-foreground/50",
          )}
          onClick={() => picker.current?.click()}
          ref={browse}
          style={{
            backgroundImage:
              "radial-gradient(circle, color-mix(in oklch, currentColor 13%, transparent) 0.65px, transparent 0.9px)",
            backgroundSize: "6px 6px",
          }}
          type="button"
        >
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 -z-10 opacity-0 motion-safe:transition-opacity",
              over && "opacity-100",
            )}
            ref={dragPattern}
            style={{
              backgroundImage:
                "radial-gradient(circle, currentColor 1.2px, transparent 1.55px)",
              backgroundSize: "7px 7px",
              maskImage:
                "radial-gradient(circle 66px at var(--drag-x, 50%) var(--drag-y, 50%), currentColor, transparent)",
            }}
          />
          <span className="grid size-10 place-items-center rounded-xl border border-border bg-card shadow-sm">
            <ImageUp aria-hidden="true" size={17} />
          </span>
          <span className="font-medium text-sm">
            {over ? "Drop to upload" : "Drop an image to upload"}
          </span>
          <span className="text-muted-foreground text-xs">
            or <span className="underline underline-offset-2">browse</span>
          </span>
        </button>
      )}
      {Boolean(error) && (
        <p className="px-2 pt-2 text-destructive-ink text-sm" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
