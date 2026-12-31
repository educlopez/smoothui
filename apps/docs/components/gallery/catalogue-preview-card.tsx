import { CatalogueBadge } from "@docs/components/component-browser";
import type { Change } from "@docs/lib/component-filters";
import type { GalleryComponentMeta } from "@docs/lib/gallery";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./catalogue-preview-card.module.css";

export const CATALOGUE_PREVIEW_SIZES =
  "(min-width: 1280px) 480px, (min-width: 768px) 50vw, 100vw";

/** Concentric with the card: its radius minus 4px of padding and 1px of border. */
export const CATALOGUE_FRAME_RADIUS = "rounded-[calc(var(--radius-3xl)-5px)]";

/** Icon button that sits over the corner of the preview. */
export const CATALOGUE_ACTION_CLASS =
  "focus-ring state-transition grid size-10 place-items-center rounded-full bg-card text-foreground outline-none hover:bg-secondary";

interface CataloguePreviewSurfaceProps extends ComponentPropsWithRef<"article"> {
  action?: ReactNode;
  change?: Change;
  href?: string;
  /** Short text at the end of the footer: a category or a date. */
  meta?: ReactNode;
  title: string;
}

/** The one card every catalogue uses: components, charts, blocks, templates. */
export function CataloguePreviewSurface({
  action,
  change,
  children,
  href,
  meta,
  title,
  ...surfaceProps
}: CataloguePreviewSurfaceProps) {
  return (
    <article
      {...surfaceProps}
      className={`${styles.card} relative isolate rounded-3xl border border-border bg-card p-1`}
      data-catalogue-preview=""
    >
      <div
        className={`relative aspect-[4/3] overflow-hidden bg-muted ${CATALOGUE_FRAME_RADIUS}`}
      >
        {children}
        {change ? (
          <CatalogueBadge
            change={change}
            className="absolute top-2.5 left-2.5 z-10"
          />
        ) : null}
      </div>
      <div className="flex min-h-10 items-center gap-3 px-2.5 text-sm">
        {href ? (
          <Link
            className="min-w-0 truncate font-medium text-foreground outline-none after:absolute after:-inset-px after:z-10 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
            href={href}
            prefetch={false}
          >
            {title}
          </Link>
        ) : (
          <span className="min-w-0 truncate font-medium text-muted-foreground">
            {title}
          </span>
        )}
        {meta ? (
          <span className="ml-auto shrink-0 text-muted-foreground text-xs">
            {meta}
          </span>
        ) : null}
      </div>
      {/* Last in the DOM so the entry itself is the card's first tab stop. */}
      {action ? (
        <div className={`${styles.reveal} absolute right-3.5 bottom-13.5 z-20`}>
          {action}
        </div>
      ) : null}
    </article>
  );
}

export function CataloguePosterCard({
  change,
  component,
  priority = false,
  shot,
}: {
  change?: Change;
  component: GalleryComponentMeta;
  priority?: boolean;
  shot?: StaticImageData;
}) {
  const planned = component.status === "planned";

  return (
    <CataloguePreviewSurface
      change={change}
      href={planned ? undefined : component.href}
      meta={planned ? "Soon" : component.category}
      title={component.title}
    >
      {shot && !planned ? (
        <div className="pointer-events-none absolute inset-4 grid place-items-center">
          <Image
            alt=""
            className="h-auto max-h-full max-w-full object-contain"
            priority={priority}
            quality={90}
            sizes={CATALOGUE_PREVIEW_SIZES}
            src={shot}
            style={{ width: shot.width / 1.6 }}
          />
        </div>
      ) : null}
    </CataloguePreviewSurface>
  );
}
