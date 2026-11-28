"use client";

import type { GalleryComponentMeta } from "@docs/lib/gallery";
import { ArrowUpRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

export interface ComponentCardProps {
  component: GalleryComponentMeta;
  /** First screenful, so the browser fetches those posters immediately. */
  priority?: boolean;
  shot?: StaticImageData;
}

/** Horizontal and vertical stage padding (`p-6` on both axes). */
export const POSTER_STAGE_INSET = 48;

/** Label row (`h-11`) plus the stage padding above and below the poster. */
export const POSTER_CHROME = 44 + POSTER_STAGE_INSET;

/**
 * Posters are captured at 2x. Display CSS pixels are the file size divided by
 * this, so a button stays a button and only wider shots shrink to the card.
 */
export const POSTER_PIXEL_RATIO = 2;

/** Icon-sized shots scale up to this so they stay readable. Wider shots do not. */
export const POSTER_MIN_CSS = 168;

export const posterDisplaySize = (shot: { height: number; width: number }) => {
  const naturalWidth = shot.width / POSTER_PIXEL_RATIO;
  const naturalHeight = shot.height / POSTER_PIXEL_RATIO;
  const scale =
    naturalWidth < POSTER_MIN_CSS ? POSTER_MIN_CSS / naturalWidth : 1;

  return {
    height: naturalHeight * scale,
    width: naturalWidth * scale,
  };
};

/** Stand-in ratio when a poster has not been captured yet. */
export const POSTER_PLACEHOLDER = { height: 3, width: 4 } as const;

export const ComponentCard = ({
  component,
  priority = false,
  shot,
}: ComponentCardProps) => {
  const isPlanned = component.status === "planned";

  return (
    <div
      className="docs-panel docs-catalogue-card group relative flex h-full flex-col overflow-hidden data-[planned]:opacity-55"
      data-planned={isPlanned ? "" : undefined}
    >
      <div className="docs-media-inset flex flex-1 items-center justify-center rounded-t-[inherit] bg-muted p-6">
        {shot && !isPlanned ? (
          <Image
            alt=""
            className="block h-auto max-w-full"
            priority={priority}
            quality={90}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            src={shot}
            style={{ width: posterDisplaySize(shot).width }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex w-full flex-col items-center justify-center gap-2 text-center text-muted-foreground text-sm"
            style={{
              aspectRatio: `${POSTER_PLACEHOLDER.width} / ${POSTER_PLACEHOLDER.height}`,
            }}
          >
            <span>{component.title}</span>
            {isPlanned ? (
              <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground uppercase tracking-wide">
                Coming soon
              </span>
            ) : null}
          </div>
        )}
      </div>
      <p className="flex h-11 items-center justify-between gap-2 px-4 font-medium text-foreground text-sm">
        <span className="truncate">{component.title}</span>
        {isPlanned ? (
          <span className="shrink-0 rounded-full bg-background/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
            Soon
          </span>
        ) : (
          <ArrowUpRight
            aria-hidden="true"
            className="docs-card-arrow size-3.5 shrink-0 text-muted-foreground"
          />
        )}
      </p>
      {isPlanned ? (
        <span
          aria-disabled="true"
          aria-label={`${component.title} — coming soon`}
          className="absolute inset-0 z-10 cursor-not-allowed"
        />
      ) : (
        <Link
          aria-label={`View ${component.title} component`}
          // Inset ring: the card clips overflow, so an outer ring would be cut.
          className="focus-ring absolute inset-0 z-10 rounded-[inherit] outline-none focus-visible:ring-inset"
          href={component.href}
        />
      )}
    </div>
  );
};
