import posters from "@docs/lib/showcase-posters.json";
import { getTemplates } from "@docs/lib/templates-gallery";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const summaries: Record<string, string> = {
  chat: "A chat workspace with conversation history, streaming replies and tool approvals.",
  dashboard:
    "A SaaS dashboard with analytics, customer records, settings and sign-in screens.",
};

export const TemplatesGalleryPage = () => (
  <ul
    className="not-prose m-0 grid list-none gap-4 p-0 md:grid-cols-2"
    data-template-showcase=""
  >
    {getTemplates().map(({ description, href, installer, slug, title }) => (
      <li className="min-w-0" key={installer}>
        <article
          className="group relative flex h-full flex-col rounded-3xl border border-border bg-card p-1.5"
          data-showcase-preview={installer}
        >
          {Object.hasOwn(posters, installer) ? (
            <picture className="relative block aspect-[5/4] overflow-hidden rounded-2xl bg-primary ring-1 ring-border ring-inset sm:aspect-[4/3]">
              <source
                media="(max-width: 639px)"
                srcSet={`/showcase/${installer}-mobile.webp`}
              />
              <Image
                alt=""
                className="object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.025]"
                fill
                src={`/showcase/${installer}-desktop.webp`}
                unoptimized
              />
            </picture>
          ) : null}
          <div className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-x-2 sm:mx-4">
            <h3 className="font-medium text-lg tracking-tight">
              <Link
                className="focus-ring rounded-sm outline-none after:absolute after:inset-0 hover:underline"
                href={href}
                prefetch={false}
              >
                {title}
              </Link>
            </h3>
            <a
              aria-label={`Open live preview of ${title} (new tab)`}
              className="focus-ring state-transition relative inline-flex h-10 items-center gap-1.5 rounded-md px-2 font-medium text-muted-foreground text-sm outline-none hover:bg-muted hover:text-foreground"
              href={`/blocks/preview/${installer}`}
              rel="noopener"
              target="_blank"
            >
              Live preview <ExternalLink aria-hidden="true" size={14} />
            </a>
          </div>
          <p className="mx-3 mt-1 mb-4 text-pretty text-muted-foreground text-sm leading-relaxed sm:mx-4">
            {summaries[slug] ?? description}
          </p>
        </article>
      </li>
    ))}
  </ul>
);
