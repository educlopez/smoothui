"use client";

import { cn } from "@repo/smoothui-utils";
import { ImagePlus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface ProofImage {
  caption: string;
  src: string;
}

export interface ContactProofProps {
  articleTitle?: string;
  className?: string;
  onSave?: (image: ProofImage) => void;
  samples?: readonly ProofImage[];
}

export default function ContactProof({
  articleTitle = "Field notes",
  samples = [],
  onSave,
  className,
}: ContactProofProps) {
  const [saved, setSaved] = useState<ProofImage[]>([]);
  const [active, setActive] = useState<ProofImage | null>(null);
  const [progress, setProgress] = useState(0);
  const [cover, setCover] = useState<ProofImage | null>(null);
  const [flight, setFlight] = useState<{
    x: number;
    y: number;
    scale: number;
  } | null>(null);
  const destination = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const sequence = useRef(0);
  const urls = useRef<string[]>([]);
  const reduced = useReducedMotion();
  const ready = reduced || progress === 1;
  const sheet = [
    ...new Map(
      [...samples, ...saved].map((image) => [image.src, image]),
    ).values(),
  ];
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.38, ease: EASE_OUT };

  useEffect(
    () => () => {
      sequence.current++;
      for (const url of urls.current) {
        URL.revokeObjectURL(url);
      }
    },
    [],
  );

  const clear = () => {
    sequence.current++;
    setActive(null);
    setProgress(0);
  };
  useEffect(() => {
    if (!active || reduced) {
      return;
    }
    const start = performance.now();
    let frame = 0;
    const run = (now: number) => {
      const t = Math.min(1, (now - start) / 1450);
      setProgress(t);
      if (t < 1) {
        frame = requestAnimationFrame(run);
      }
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced]);
  const decode = async (item: ProofImage, from?: DOMRect | null) => {
    const request = ++sequence.current;
    setError("");
    setActive(null);
    setProgress(0);
    const target = destination.current?.getBoundingClientRect();
    setFlight(
      !reduced && from && target
        ? {
            scale: Math.max(0.1, from.width / Math.max(1, target.width)),
            x: (from.left + from.right - target.left - target.right) / 2,
            y: (from.top + from.bottom - target.top - target.bottom) / 2,
          }
        : null,
    );
    const img = new Image();
    img.src = item.src;
    try {
      await img.decode();
      if (request === sequence.current) {
        setActive(item);
      }
    } catch {
      if (request === sequence.current) {
        setError("Could not open this image.");
      }
    }
  };
  const select = (file: File | undefined) => {
    if (!file) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    const src = URL.createObjectURL(file);
    urls.current.push(src);
    const suffix = file.name.lastIndexOf(".");
    decode({
      caption: suffix > 0 ? file.name.slice(0, suffix) : file.name,
      src,
    });
  };

  return (
    <section
      aria-label="Contact proof"
      className={cn(
        "w-full max-w-[32rem] rounded-3xl border border-border bg-card p-4",
        className,
      )}
    >
      <div className="mb-3 font-semibold text-sm tracking-tight">
        {articleTitle}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
        <div className="flex max-h-56 flex-wrap content-start gap-1.5 overflow-auto">
          {sheet.map((image, index) => (
            <button
              aria-label={`Proof ${image.caption}`}
              className="focus-ring size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted outline-none"
              draggable
              key={image.src}
              onClick={(event) =>
                decode(image, event.currentTarget.getBoundingClientRect())
              }
              onDragStart={(event) => {
                origin.current = event.currentTarget.getBoundingClientRect();
                event.dataTransfer.setData(
                  "application/x-smoothui-proof",
                  String(index),
                );
                event.dataTransfer.effectAllowed = "copy";
              }}
              type="button"
            >
              <img
                height={160}
                width={320}
                alt=""
                className="size-full object-cover"
                draggable={false}
                src={image.src}
              />
            </button>
          ))}
        </div>
        <div>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: The drop zone has a separate native file picker. */}
          {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: Drag is supplementary to the native picker. */}
          <div
            className={cn(
              "relative isolate aspect-[2/1] min-h-40 w-full min-w-0 rounded-xl border border-border bg-muted/70",
              over && "ring-2 ring-ring/60",
            )}
            data-contact-drop=""
            ref={destination}
            onDragLeave={() => setOver(false)}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(true);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setOver(false);
              if (event.dataTransfer.files.length) {
                select(event.dataTransfer.files[0]);
                return;
              }
              const raw = event.dataTransfer.getData(
                "application/x-smoothui-proof",
              );
              const item = raw ? sheet[Number(raw)] : undefined;
              if (item) {
                decode(item, origin.current);
              }
            }}
          >
            <input
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                select(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
              ref={input}
              type="file"
            />
            <AnimatePresence initial={false} mode="sync">
              {active ? (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
                  exit={{ opacity: 0 }}
                  initial={false}
                  key={active.src}
                  transition={transition}
                >
                  <motion.img
                    animate={{
                      clipPath: flight
                        ? [
                            "polygon(0 11%, 93% 0, 100% 88%, 7% 100%)",
                            "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
                          ]
                        : undefined,
                      rotate: flight ? [-10, 2, 0] : 0,
                      scale: flight ? [flight.scale, 1.055, 1] : 1,
                      skewY: flight ? [8, -3, 0] : 0,
                      x: 0,
                      y: 0,
                    }}
                    initial={flight ? { x: flight.x, y: flight.y } : false}
                    height={160}
                    width={320}
                    alt={active.caption}
                    className="absolute inset-0 size-full rounded-[inherit] object-cover"
                    src={active.src}
                    style={{
                      filter: `grayscale(${ready ? 0 : 1 - Math.max(0, (progress - 0.79) / 0.21)})`,
                    }}
                    transition={transition}
                  />
                  {ready ? null : (
                    <motion.div
                      animate={{ opacity: [0, 1, 1], rotate: [-14, 8, 0] }}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 right-3 origin-top rounded-md border border-border bg-popover px-2 py-1 font-medium text-popover-foreground text-xs"
                      transition={{
                        delay: flight ? 0.24 : 0,
                        duration: 0.4,
                        ease: EASE_OUT,
                      }}
                    >
                      Importing
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <motion.button
                  animate={{ opacity: 1 }}
                  className="focus-ring absolute inset-0 grid place-content-center justify-items-center gap-2 rounded-[inherit] p-4 text-muted-foreground text-xs outline-none focus-visible:ring-inset"
                  exit={{ opacity: 0 }}
                  key="empty"
                  onClick={() => input.current?.click()}
                  transition={transition}
                  type="button"
                >
                  {cover ? (
                    <>
                      <img
                        alt={cover.caption}
                        className="absolute inset-0 size-full rounded-xl object-cover"
                        height={160}
                        src={cover.src}
                        width={320}
                      />
                      <span className="sr-only">
                        Replace cover for {articleTitle}
                      </span>
                    </>
                  ) : (
                    <>
                      <ImagePlus aria-hidden="true" className="size-5" />
                      Drop or choose an image
                    </>
                  )}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          <div className="mt-2 flex min-h-10 items-center justify-between gap-2">
            {active ? (
              <>
                <div className="min-w-0 flex-1">
                  {ready ? (
                    <div className="truncate font-medium text-xs">
                      {active.caption}
                    </div>
                  ) : (
                    <div className="space-y-1 text-muted-foreground text-xs">
                      <div>Importing</div>
                      <div
                        aria-label="Importing image"
                        aria-valuenow={Math.round(progress * 100)}
                        className="h-1 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                      >
                        <div
                          className="h-full origin-left rounded-full bg-brand"
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
                <button
                  className="focus-ring grid min-h-10 place-items-center rounded-lg border border-border px-2 text-xs outline-none"
                  onClick={clear}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="focus-ring min-h-10 shrink-0 rounded-lg bg-primary px-3 font-medium text-primary-foreground text-xs outline-none disabled:opacity-45"
                  disabled={!ready}
                  onClick={() => {
                    setCover(active);
                    setSaved((items) =>
                      items.includes(active) ? items : [...items, active],
                    );
                    onSave?.(active);
                    clear();
                  }}
                  type="button"
                >
                  Save
                </button>
              </>
            ) : null}
            {error ? (
              <span className="text-destructive-ink text-xs" role="status">
                {error}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
