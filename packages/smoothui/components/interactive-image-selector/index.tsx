"use client";

import { cn } from "@repo/smoothui-utils";
import { Check, Share2, Trash2 } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { type Ref, useRef, useState } from "react";
import {
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "../../lib/animation";

export interface ImageData {
  alt?: string;
  id: number;
  src: string;
}

export interface InteractiveImageSelectorProps {
  className?: string;
  images: ImageData[];
  onChange?: (selected: number[]) => void;
  onDelete?: (deleted: number[]) => void;
  onShare?: (selected: number[]) => void;
  selectable?: boolean;
  selectedImages?: number[];
}

function Tile({
  image,
  onSelect,
  ref,
  selected,
  selecting,
}: {
  image: ImageData;
  onSelect: () => void;
  ref?: Ref<HTMLLIElement>;
  selected: boolean;
  selecting: boolean;
}) {
  const present = useIsPresent();
  const reduce = useReducedMotion();
  const name = image.alt ?? `Gallery item ${image.id}`;
  const content = (
    <img
      alt={selecting ? "" : name}
      className="size-full object-cover"
      draggable={false}
      height={200}
      loading="lazy"
      src={image.src}
      width={200}
    />
  );
  return (
    <motion.li
      animate={{ opacity: 1, scale: 1 }}
      className="relative aspect-square min-w-0"
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      inert={!present}
      initial={reduce ? false : { opacity: 0, scale: 0.95 }}
      layout={reduce ? false : "position"}
      ref={ref}
      transition={reduce ? DURATION_INSTANT : SPRING_DEFAULT}
    >
      {selecting ? (
        <button
          aria-label={name}
          aria-pressed={selected}
          className="focus-ring relative block size-full cursor-pointer overflow-hidden rounded-xl outline-none focus-visible:ring-inset"
          onClick={onSelect}
          type="button"
        >
          {content}
          <span
            aria-hidden="true"
            className={cn(
              "state-transition absolute inset-0 rounded-[inherit] border-2 border-transparent",
              selected && "border-brand",
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              "state-transition absolute right-2 bottom-2 grid size-6 place-items-center rounded-full border border-card opacity-75",
              selected
                ? "bg-brand text-on-brand opacity-100"
                : "bg-foreground/30",
            )}
          >
            {selected ? <Check size={14} strokeWidth={2.5} /> : null}
          </span>
        </button>
      ) : (
        <div className="size-full overflow-hidden rounded-xl">{content}</div>
      )}
    </motion.li>
  );
}

export default function InteractiveImageSelector({
  images,
  selectedImages: controlled,
  onChange,
  onDelete,
  onShare,
  className,
  selectable = false,
}: InteractiveImageSelectorProps) {
  const [removed, setRemoved] = useState<Set<number>>(() => new Set());
  const [internalSelected, setInternalSelected] = useState<number[]>([]);
  const [selecting, setSelecting] = useState(selectable);
  const control = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const visible = images.filter((image) => !removed.has(image.id));
  const selected = (controlled ?? internalSelected).filter((id) =>
    visible.some((image) => image.id === id),
  );
  const update = (next: number[]) => {
    setInternalSelected(next);
    onChange?.(next);
  };
  const cancel = () => {
    setSelecting(false);
    update([]);
    control.current?.focus();
  };
  const remove = () => {
    if (selected.length === 0) {
      return;
    }
    setRemoved((previous) => new Set([...previous, ...selected]));
    onDelete?.(selected);
    update([]);
    control.current?.focus();
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape cancels selection from any control in the gallery.
    <section
      aria-label="Image gallery"
      className={cn("mx-auto grid w-full max-w-[500px] gap-3", className)}
      onKeyDown={(event) => {
        if (selecting && event.key === "Escape") {
          event.stopPropagation();
          cancel();
        }
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-foreground text-sm" role="status">
          {selecting
            ? `${selected.length} selected`
            : `${visible.length} photos`}
        </p>
        <div className="flex items-center gap-1">
          {removed.size > 0 ? (
            <button
              className="focus-ring state-transition min-h-10 rounded-full px-3 text-muted-foreground text-xs outline-none hover:bg-muted"
              onClick={() => {
                setRemoved(new Set());
                cancel();
              }}
              type="button"
            >
              Restore
            </button>
          ) : null}
          <button
            aria-label={selecting ? "Cancel selection" : "Select images"}
            aria-pressed={selecting}
            className="focus-ring state-transition min-h-10 rounded-full bg-primary px-4 font-medium text-primary-foreground text-sm outline-none hover:bg-muted"
            onClick={() => (selecting ? cancel() : setSelecting(true))}
            ref={control}
            type="button"
          >
            {selecting ? "Cancel" : "Select"}
          </button>
        </div>
      </div>
      <ul className="relative grid grid-cols-3 gap-1.5">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((image) => (
            <Tile
              image={image}
              key={image.id}
              onSelect={() =>
                update(
                  selected.includes(image.id)
                    ? selected.filter((id) => id !== image.id)
                    : [...selected, image.id],
                )
              }
              selected={selected.includes(image.id)}
              selecting={selecting}
            />
          ))}
        </AnimatePresence>
      </ul>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-border p-4 text-center text-muted-foreground text-sm">
          No photos
        </p>
      ) : null}
      {selecting ? (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="overlay-surface mx-auto flex items-center gap-2 rounded-full bg-popover p-1 text-popover-foreground"
          initial={reduce ? false : { opacity: 0, y: 6 }}
          transition={
            reduce ? DURATION_INSTANT : { duration: 0.2, ease: EASE_OUT }
          }
        >
          {onShare ? (
            <button
              aria-label="Share selected images"
              className="focus-ring state-transition grid size-10 cursor-pointer place-items-center rounded-full outline-none hover:bg-muted disabled:opacity-40"
              disabled={selected.length === 0}
              onClick={() => onShare(selected)}
              type="button"
            >
              <Share2 aria-hidden="true" size={16} />
            </button>
          ) : null}
          <button
            aria-label="Remove selected images"
            className="focus-ring state-transition grid size-10 cursor-pointer place-items-center rounded-full outline-none hover:bg-muted disabled:opacity-40"
            disabled={selected.length === 0}
            onClick={remove}
            type="button"
          >
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </motion.div>
      ) : (
        <div aria-hidden="true" className="h-12" />
      )}
    </section>
  );
}
