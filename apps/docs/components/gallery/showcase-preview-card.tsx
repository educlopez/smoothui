import posters from "@docs/lib/showcase-posters.json";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface Dimensions {
  height: number;
  width: number;
}
const shots: Partial<
  Record<string, { desktop: Dimensions; mobile: Dimensions }>
> = posters;

interface ShowcasePreviewCardProps {
  description?: string;
  href: string;
  id: string;
  title: string;
}

export function ShowcasePreviewCard({
  description,
  href,
  id,
  title,
}: ShowcasePreviewCardProps) {
  const shot = shots[id];
  return (
    <article data-showcase-preview={id}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-1">
        <div className="min-w-0">
          <Link
            className="focus-ring inline-flex min-h-10 items-center rounded-sm font-medium text-base text-foreground outline-none hover:underline"
            href={href}
            prefetch={false}
          >
            {title}
          </Link>
          {description ? (
            <p className="m-0 max-w-prose text-muted-foreground text-sm">
              {description}
            </p>
          ) : null}
        </div>
        <a
          aria-label={`Open live preview of ${title} (new tab)`}
          className="focus-ring state-transition inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md bg-secondary px-3 font-medium text-foreground text-sm outline-none hover:bg-muted"
          href={`/blocks/preview/${id}`}
          rel="noopener"
          target="_blank"
        >
          Live preview
          <ExternalLink aria-hidden="true" size={16} />
        </a>
      </div>
      {shot ? (
        <picture className="block overflow-hidden rounded-xl border border-border bg-background">
          <source
            height={shot.mobile.height}
            media="(max-width: 639px)"
            srcSet={`/showcase/${id}-mobile.webp`}
            width={shot.mobile.width}
          />
          <Image
            alt=""
            className="block h-auto w-full"
            height={shot.desktop.height}
            src={`/showcase/${id}-desktop.webp`}
            unoptimized
            width={shot.desktop.width}
          />
        </picture>
      ) : null}
    </article>
  );
}
