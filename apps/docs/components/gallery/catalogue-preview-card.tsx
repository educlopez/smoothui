import { ChangeBadge } from "@docs/components/component-browser";
import type { GalleryComponentMeta } from "@docs/lib/gallery";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./catalogue-preview-card.module.css";

export const CATALOGUE_PREVIEW_FRAME = {
  chrome: 0,
  height: 900,
  width: 1200,
} as const;

export const CATALOGUE_PREVIEW_SIZES =
  "(min-width: 1280px) 420px, (min-width: 768px) 50vw, 100vw";

interface CataloguePreviewSurfaceProps
  extends ComponentPropsWithRef<"article"> {
  action?: ReactNode;
  hasPoster?: boolean;
  href?: string;
  planned?: boolean;
  title: string;
}

const TITLE_CLASS =
  "absolute bottom-2.5 left-2.5 flex min-h-10 max-w-[calc(100%-72px)] items-center rounded-full bg-card px-3.5 text-foreground text-sm";
export function CataloguePreviewSurface({
  action,
  children,
  hasPoster = true,
  href,
  planned = false,
  title,
  ...surfaceProps
}: CataloguePreviewSurfaceProps) {
  const titleClass = `${TITLE_CLASS} ${hasPoster ? styles.reveal : ""}`;

  return (
    <article
      {...surfaceProps}
      className={`${styles.card} relative isolate aspect-[4/3] overflow-hidden rounded-2xl bg-muted`}
      data-catalogue-preview=""
    >
      {children}
      <ChangeBadge href={href} card />
      {href ? (
        <Link
          aria-label={`View ${title}`}
          className="focus-ring absolute inset-0 z-10 rounded-[inherit] outline-none focus-visible:ring-inset"
          href={href}
        >
          <span className={titleClass}>
            <span className="truncate">{title}</span>
          </span>
        </Link>
      ) : (
        <div className={titleClass}>
          <span className="truncate">{title}</span>
          {planned ? (
            <span className="ml-2 shrink-0 text-muted-foreground text-xs">
              Soon
            </span>
          ) : null}
        </div>
      )}
      {action ? (
        <div className={`${styles.reveal} absolute right-2.5 bottom-2.5 z-20`}>
          {action}
        </div>
      ) : null}
    </article>
  );
}

export function CataloguePosterCard({
  component,
  priority = false,
  shot,
}: {
  component: GalleryComponentMeta;
  priority?: boolean;
  shot?: StaticImageData;
}) {
  const planned = component.status === "planned";

  return (
    <CataloguePreviewSurface
      hasPoster={Boolean(shot) && !planned}
      href={planned ? undefined : component.href}
      planned={planned}
      title={component.title}
    >
      {shot && !planned ? (
        <div className="pointer-events-none absolute inset-x-4 top-3 bottom-11 grid place-items-center">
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
