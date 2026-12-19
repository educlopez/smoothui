import { SectionHeader } from "@docs/components/landing/section-header";
import { FloatingCoffee } from "@docs/components/mascot/floating-coffees";
import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";

const CHAT_TEMPLATE = {
  detail:
    "A complete assistant workspace, from the conversation sidebar to the composer.",
  href: "/docs/templates/chat",
  id: "chat-template",
  title: "Chat Template",
};

const BLOCKS = [
  {
    detail:
      "Give the product a strong opening without starting from a blank page.",
    href: "/docs/blocks/hero",
    id: "header-3",
    title: "Hero sections",
  },
  {
    detail: "Compare plans and give each one a clear next step.",
    href: "/docs/blocks/pricing",
    id: "pricing-3",
    title: "Pricing blocks",
  },
  {
    detail:
      "A featured quote surrounded by animated tiles that change as you browse.",
    href: "/docs/blocks/testimonial",
    id: "testimonials-4",
    title: "Testimonial Mosaic",
  },
  {
    detail: "Make the key features easy to scan in an editorial grid.",
    href: "/docs/blocks/features",
    id: "features-3",
    title: "Feature sections",
  },
];

type ShowcaseItem = (typeof BLOCKS)[number];

function ShowcaseCard({ detail, href, id, title }: ShowcaseItem) {
  return (
    <Link
      className="group focus-ring state-transition block min-w-0 overflow-hidden rounded-3xl border border-border bg-card p-1.5 outline-none hover:border-foreground/30"
      href={href}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-primary">
        <Image
          alt=""
          className="object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.025]"
          fill
          sizes="(min-width: 768px) 48vw, 95vw"
          src={`/showcase/${id}-desktop.webp`}
          unoptimized
        />
      </div>
      <div className="flex items-start justify-between gap-4 px-3 py-4 sm:px-5 sm:py-5">
        <div>
          <h3 className="font-medium text-lg tracking-tight">{title}</h3>
          <p className="mt-1 text-pretty text-muted-foreground text-sm leading-relaxed">
            {detail}
          </p>
        </div>
        <IconArrowUpRightFill24
          aria-hidden
          className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-brand"
        />
      </div>
    </Link>
  );
}

function CatalogueHeading({
  description,
  href,
  label,
  title,
}: {
  description: string;
  href: string;
  label: string;
  title: string;
}) {
  return (
    <div className="grid items-end gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <SectionHeader align="left" title={title} />
      <div className="max-w-md md:justify-self-end">
        <p className="text-pretty text-muted-foreground leading-relaxed">
          {description}
        </p>
        <Link
          className="focus-ring mt-2 inline-flex min-h-10 items-center gap-2 rounded-sm font-medium text-sm outline-none hover:underline"
          href={href}
        >
          {label}
          <IconArrowUpRightFill24 aria-hidden className="size-4" />
        </Link>
      </div>
    </div>
  );
}

export function BlockCategories() {
  return (
    <section className="w-full py-20 md:py-28" id="blocks">
      <CatalogueHeading
        description="Build the page one section at a time, with blocks you can install and edit as easily as a component."
        href="/docs/blocks"
        label="All blocks"
        title="Make the page one block at a time."
      />
      <div className="relative mt-9 grid gap-4 md:grid-cols-2">
        <FloatingCoffee
          outfit="affogato"
          className="pointer-events-none absolute -top-10 left-1/2 z-10 hidden size-24 -translate-x-1/2 -rotate-12 lg:block"
        />
        {BLOCKS.map((item) => (
          <ShowcaseCard key={item.id} {...item} />
        ))}
      </div>
    </section>
  );
}

export function TemplateShowcase() {
  return (
    <section
      className="w-full border-border border-t py-20 md:py-28"
      id="templates"
    >
      <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="max-w-lg">
          <SectionHeader
            align="left"
            description="Start from a full interface, with the layout and interactions already in place."
            title="Start with the whole experience."
          />
          <Link
            className="focus-ring mt-4 inline-flex min-h-10 items-center gap-2 rounded-sm font-medium text-sm outline-none hover:underline"
            href="/docs/templates"
          >
            All templates
            <IconArrowUpRightFill24 aria-hidden className="size-4" />
          </Link>
        </div>
        <ShowcaseCard {...CHAT_TEMPLATE} />
      </div>
    </section>
  );
}
