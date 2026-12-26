"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { ChevronUp, Share, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import useMeasure from "react-use-measure";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export interface ImageMetadata {
  by: string;
  created: string;
  source: string;
  updated: string;
}

export interface ImageMetadataPreviewProps {
  alt?: string;
  description?: string;
  filename?: string;
  imageSrc: string;
  metadata: ImageMetadata;
  onShare?: () => void;
}

export default function ImageMetadataPreview({
  imageSrc,
  alt = "Image preview",
  filename = "screenshot.png",
  description = "No description",
  metadata,
  onShare,
}: ImageMetadataPreviewProps) {
  const [open, setOpen] = useState(false);
  const [measure, bounds] = useMeasure();
  const panelId = useId();
  const reduce = useReducedMotion();
  const tween = reduce ? DURATION_INSTANT : SPRING_DEFAULT;
  const rows = [
    { term: "Created", value: metadata.created },
    { term: "Updated", value: metadata.updated },
    { term: "By", value: metadata.by },
    { term: "Source", value: metadata.source },
  ];

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape closes details from either toolbar control.
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes details from either toolbar control.
    <div
      className="relative mx-auto grid w-[min(100%,22rem)] gap-2 pt-16"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <motion.div
        animate={{
          y: !open || reduce ? 0 : -Math.min(56, bounds.height * 0.38),
        }}
        className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted"
        initial={false}
        transition={tween}
      >
        <img
          alt={alt}
          className="size-full object-cover"
          draggable={false}
          height={264}
          src={imageSrc}
          width={352}
        />
      </motion.div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="overlay-surface absolute inset-x-1 bottom-14 z-10 rounded-(--sui-panel-radius) border border-border bg-popover px-4 py-3 text-popover-foreground"
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            id={panelId}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            transition={tween}
          >
            <div className="space-y-3" ref={measure}>
              <div>
                <p className="break-all font-medium text-sm">{filename}</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {description}
                </p>
              </div>
              <dl className="grid gap-1.5 border-border border-t pt-2.5 text-xs">
                {rows.map(({ term, value }) => (
                  <div
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-2"
                    key={term}
                  >
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd className="break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate font-medium text-foreground text-xs">
          {filename}
        </p>
        {onShare ? (
          <SmoothButton
            aria-label="Share"
            onClick={onShare}
            shape="pill"
            size="icon"
            type="button"
            variant="outline"
          >
            <Share aria-hidden="true" size={16} />
          </SmoothButton>
        ) : null}
        <SmoothButton
          aria-controls={open ? panelId : undefined}
          aria-expanded={open}
          aria-label={open ? "Close metadata preview" : "Open Metadata Preview"}
          onClick={() => setOpen((value) => !value)}
          shape="pill"
          size="icon"
          type="button"
          variant="outline"
        >
          {open ? (
            <X aria-hidden="true" size={16} />
          ) : (
            <ChevronUp aria-hidden="true" size={16} />
          )}
        </SmoothButton>
      </div>
    </div>
  );
}
