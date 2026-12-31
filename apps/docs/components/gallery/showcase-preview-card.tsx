import posters from "@docs/lib/showcase-posters.json";
import { cn } from "@repo/smoothui-utils";
import Image from "next/image";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";
import {
  CATALOGUE_ACTION_CLASS,
  CataloguePreviewSurface,
} from "./catalogue-preview-card";

interface Dimensions {
  height: number;
  width: number;
}
const shots: Partial<
  Record<string, { desktop: Dimensions; mobile: Dimensions }>
> = posters;

/** Taller than this and the sheet runs off the bottom of the frame. */
const TALL_RATIO = 1.5;
const isTall = ({ height, width }: Dimensions) => width / height < TALL_RATIO;

const addedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

interface ShowcasePreviewCardProps {
  /** ISO date the entry was published. */
  added: string;
  href: string;
  id: string;
  isNew: boolean;
  title: string;
}

/** Catalogue card for blocks and templates, with a link to the live page. */
export function ShowcasePreviewCard({
  added,
  href,
  id,
  isNew,
  title,
}: ShowcasePreviewCardProps) {
  const shot = shots[id];
  return (
    <CataloguePreviewSurface
      action={
        <a
          aria-label={`Open live preview of ${title} (new tab)`}
          className={CATALOGUE_ACTION_CLASS}
          href={`/blocks/preview/${id}`}
          rel="noopener"
          target="_blank"
        >
          <IconArrowUpRightFill24 aria-hidden="true" size={16} />
        </a>
      }
      change={isNew ? "New" : undefined}
      data-showcase-preview={id}
      href={href}
      meta={<time dateTime={added}>{addedFormat.format(new Date(added))}</time>}
      title={title}
    >
      {shot ? (
        <picture
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center px-5",
            isTall(shot.mobile) && "max-sm:items-start max-sm:pt-11",
            isTall(shot.desktop) && "sm:items-start sm:pt-11",
          )}
        >
          <source
            height={shot.mobile.height}
            media="(max-width: 639px)"
            srcSet={`/showcase/${id}-mobile.webp`}
            width={shot.mobile.width}
          />
          <Image
            alt=""
            className="h-auto w-full rounded-lg border border-border bg-background"
            height={shot.desktop.height}
            src={`/showcase/${id}-desktop.webp`}
            unoptimized
            width={shot.desktop.width}
          />
        </picture>
      ) : null}
    </CataloguePreviewSurface>
  );
}
