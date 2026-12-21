"use client";
import { cn } from "@repo/smoothui-utils";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_IN_OUT, EASE_OUT } from "../../lib/animation";

export interface ReflowPhoto {
  id: string;
  image: ReactNode;
  label: string;
}
export interface PhotoReflowProps {
  className?: string;
  photos: readonly ReflowPhoto[];
}
const plans = ["Mosaic", "Feature", "Row"] as const;
export default function PhotoReflow({ className, photos }: PhotoReflowProps) {
  const [plan, setPlan] = useState<(typeof plans)[number]>("Mosaic");
  const [open, setOpen] = useState<string | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const lastOpened = useRef<string | null>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const reduced = useReducedMotion();
  const id = useId();
  const t = {
    duration: reduced ? DURATION_INSTANT.duration : 0.36,
    ease: EASE_IN_OUT,
  };
  const selected = photos.find((photo) => photo.id === open);
  useEffect(() => {
    if (open) {
      close.current?.focus();
    } else {
      const previous = lastOpened.current;
      if (previous) {
        tiles.current.get(previous)?.focus({ preventScroll: true });
      }
    }
  }, [open]);
  function placement(i: number) {
    if (plan === "Row") {
      return "col-span-1 row-span-2";
    }
    if ((plan === "Mosaic" && i === 0) || (plan === "Feature" && i === 2)) {
      return "col-span-2 row-span-2";
    }
    return "col-span-1 row-span-1";
  }
  return (
    <LayoutGroup id={id}>
      <div
        className={cn(
          "relative grid min-h-[min(22rem,100dvh)] w-full place-content-center px-4 py-5",
          className,
        )}
      >
        <div
          className="w-[min(34rem,calc(100vw-2.5rem))] max-w-full"
          inert={open !== null}
        >
          <fieldset
            aria-label="Photo layout"
            className="mx-auto mb-3 flex w-fit gap-1 rounded-full bg-muted p-1"
          >
            {plans.map((item) => (
              <button
                aria-pressed={item === plan}
                className={cn(
                  "focus-ring min-h-8 rounded-full px-3 text-xs outline-none",
                  item === plan ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
                key={item}
                onClick={() => setPlan(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </fieldset>
          <div className="grid h-[clamp(9.5rem,38vw,16rem)] grid-flow-dense grid-cols-3 grid-rows-2 gap-2">
            {photos.map((photo, index) => (
              <div
                className={cn("min-h-0 min-w-0", placement(index))}
                key={photo.id}
                style={{ order: plan === "Feature" ? (index + 1) % 3 : index }}
              >
                {photo.id === open ? null : (
                  <motion.button
                    aria-label={photo.label}
                    className="focus-ring relative block size-full overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-inset [&_img]:object-cover"
                    initial={false}
                    layout={!reduced}
                    layoutId={reduced ? undefined : photo.id}
                    ref={(node) => {
                      if (node) {
                        tiles.current.set(photo.id, node);
                      } else {
                        tiles.current.delete(photo.id);
                      }
                    }}
                    onClick={() => {
                      lastOpened.current = photo.id;
                      setOpen(photo.id);
                    }}
                    transition={t}
                    type="button"
                  >
                    {photo.image}
                  </motion.button>
                )}
              </div>
            ))}
          </div>
        </div>
        <AnimatePresence>
          {selected ? (
            <motion.div
              animate={{ opacity: 1 }}
              aria-label={selected.label}
              aria-modal="true"
              className="absolute inset-0 z-10 grid place-items-center bg-background/70 p-4 backdrop-blur-md"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="lightbox"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(null);
                }
              }}
              role="dialog"
              transition={{
                duration: reduced ? DURATION_INSTANT.duration : 0.22,
                ease: EASE_OUT,
              }}
            >
              <button
                aria-label="Close photo"
                className="focus-ring absolute inset-0 outline-none focus-visible:ring-inset"
                onClick={() => setOpen(null)}
                ref={close}
                type="button"
              />
              <motion.div
                className="pointer-events-none relative aspect-[3/2] w-[min(92%,39rem)] overflow-hidden rounded-xl [&_img]:object-cover"
                layoutId={reduced ? undefined : selected.id}
                transition={t}
              >
                {selected.image}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
