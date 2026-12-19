"use client";

import { SectionHeader } from "@docs/components/landing/section-header";
import {
  TESTIMONIAL_CENTERS,
  TESTIMONIAL_SIDES,
} from "@docs/lib/home-testimonials";
import Image from "next/image";
import {
  IconArrowUpRightFill24,
  IconChevronDownFill24,
} from "nucleo-core-fill-24";
import { useId, useState } from "react";

interface Mention {
  detail: string;
  handle?: string;
  href: string;
  image: string;
  outlet: string;
  title?: string;
}

const social = [
  ...TESTIMONIAL_SIDES.flatMap((slot) =>
    slot && (slot.data.id === "pete" || slot.data.id === "potato")
      ? [slot.data]
      : []
  ),
  ...TESTIMONIAL_CENTERS.flatMap(({ data }) =>
    data.id === "orcdev" ? [data] : []
  ),
].map(
  ({ id, handle, name, quote, tweetUrl }): Mention => ({
    detail: quote,
    handle,
    href: tweetUrl,
    image: `/community-marks/people/${id}.webp`,
    outlet: name,
  })
);

const coverage: Mention[] = [
  {
    detail:
      "Shikhil Saxena on how the library approaches animation, themes and consistency.",
    href: "https://peerlist.io/saxenashikhil/articles/smoothui-a-beautiful-motiondriven-ui-library-for-react-devel",
    image: "/community-marks/peerlist.png",
    outlet: "Peerlist",
    title: "A closer look at SmoothUI’s motion",
  },
  {
    detail:
      "jQueryScript takes a look at the registry, TypeScript support and installing components one at a time.",
    href: "https://dev.to/jqueryscript/smoothui-40-animated-react-components-with-motion-8e5",
    image: "/community-marks/dev.png",
    outlet: "DEV Community",
    title: "What ships when you install a component",
  },
  {
    detail:
      "An independent dashboard built with File Tree, Float Input, Pinned List, Rich Popover and Smooth Button.",
    href: "https://componenthunt.dev/lands/smoothui",
    image: "/community-marks/component-hunt.png",
    outlet: "Component Hunt",
    title: "Built with SmoothUI: Fieldwork",
  },
];

const mentions = social.flatMap((post, index) => {
  const article = coverage[index];
  return article ? [post, article] : [post];
});
const VISIBLE_COUNT = 4;

function MentionEntry({ detail, handle, href, image, outlet, title }: Mention) {
  return (
    <li className="min-w-0 border-border border-t">
      <a
        className="group focus-ring state-transition flex h-full flex-col gap-3 px-4 py-5 outline-none hover:bg-muted/70 focus-visible:ring-inset sm:px-6 sm:py-7"
        href={href}
        rel="noopener noreferrer"
        target="_blank"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-card">
            <Image
              alt=""
              className={
                handle
                  ? "size-full object-cover"
                  : "max-h-4 w-auto max-w-7 object-contain"
              }
              height={36}
              src={image}
              width={36}
            />
          </span>
          <div className="min-w-0 grow">
            <p className="truncate font-medium text-sm">{outlet}</p>
            <p className="truncate text-muted-foreground text-xs">
              {handle || "Independent coverage"}
            </p>
          </div>
          <IconArrowUpRightFill24
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
          />
        </div>
        {title ? (
          <div>
            <p className="font-medium text-sm">{title}</p>
            <p className="mt-1 text-pretty text-muted-foreground text-sm leading-relaxed">
              {detail}
            </p>
          </div>
        ) : (
          <blockquote className="text-pretty text-foreground leading-relaxed">
            “{detail}”
          </blockquote>
        )}
      </a>
    </li>
  );
}

export function WhatTheySay() {
  const id = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      className="relative w-full bg-background px-8 py-20 md:py-28"
      id="community-mentions"
    >
      <SectionHeader
        align="left"
        description="Direct reactions to SmoothUI, independent write-ups and an example of what someone built with the source."
        title="SmoothUI out in the wild."
      />
      <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-card">
        <ul className="grid border-border border-b md:grid-cols-2 md:[&>li:nth-child(2)]:border-t-0 md:[&>li:nth-child(even)]:border-l [&>li]:first:border-t-0">
          {mentions.slice(0, VISIBLE_COUNT).map((post) => (
            <MentionEntry {...post} key={post.href} />
          ))}
        </ul>
        <div hidden={!expanded} id={id}>
          <ul className="grid border-border border-b md:grid-cols-2 md:[&>li:nth-child(2)]:border-t-0 md:[&>li:nth-child(even)]:border-l [&>li]:first:border-t-0">
            {mentions.slice(VISIBLE_COUNT).map((post) => (
              <MentionEntry {...post} key={post.href} />
            ))}
          </ul>
        </div>
        <div className="flex justify-center bg-linear-to-b from-card to-primary/65 px-4 py-4">
          <button
            aria-controls={id}
            aria-expanded={expanded}
            className="group focus-ring state-transition inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 font-medium text-sm outline-none hover:bg-muted"
            onClick={() => setExpanded(!expanded)}
            type="button"
          >
            {expanded
              ? "Show fewer posts"
              : `Show all ${mentions.length} posts`}
            <IconChevronDownFill24
              aria-hidden
              className="size-3 group-aria-expanded:rotate-180 motion-safe:transition-transform"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
