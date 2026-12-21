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
import { IconThreads, IconXTwitter } from "nucleo-social-media";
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
      : [],
  ),
  ...TESTIMONIAL_CENTERS.flatMap(({ data }) =>
    data.id === "orcdev" ? [data] : [],
  ),
].map(({ id, handle, name, quote, tweetUrl }): Mention => ({
  detail: quote,
  handle,
  href: tweetUrl,
  image: `/community-marks/people/${id}.webp`,
  outlet: name,
}));

const coverage: Mention[] = [
  {
    detail:
      "汤圆 explains how to install SmoothUI components with MCP and why stacking complex animations can slow a page down.",
    href: "https://forum.trae.cn/t/topic/609636",
    image: "/community-marks/trae.png",
    outlet: "TRAE Community",
    title: "Where motion helps and what it costs",
  },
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
  {
    detail:
      "Tailkits walks through installing individual components and adapting their source to an existing project.",
    href: "https://tailkits.com/components/smoothui/",
    image: "/community-marks/tailkits.svg",
    outlet: "Tailkits",
    title: "From registry to local source",
  },
  {
    detail:
      "All Shadcn looks at SmoothUI through its interactive examples, from text scrambles to video galleries and sliders.",
    href: "https://allshadcn.com/blocks/smoothui/",
    image: "/community-marks/all-shadcn.png",
    outlet: "All Shadcn",
    title: "A tour of the interactive demos",
  },
  {
    detail:
      "Mainstream covers how SmoothUI combines motion with Tailwind utilities and support for light and dark themes.",
    href: "https://mainstream.dev/smooth-ui",
    image: "/community-marks/mainstream.png",
    outlet: "Mainstream",
    title: "Customizing animated React components",
  },
];

const featured: Mention[] = [
  {
    detail:
      "SmoothUI is a fantastic library packed with prebuilt animations and UI components, built for modern React apps.",
    handle: "@rammcodes_",
    href: "https://www.threads.com/@rammcodes_/post/DJPAuOvSQx3",
    image: "/community-marks/people/ram.jpg",
    outlet: "Ram Maheshwari",
  },
  {
    detail:
      "Exploring dark theme dashboards with components from smoothUI And damn the result turned out to be smootthhhh..",
    handle: "@Kunika34979994",
    href: "https://x.com/Kunika34979994/status/2129188755630411912",
    image: "/community-marks/people/kunika.jpg",
    outlet: "Kunika",
  },
  {
    detail:
      "Inspired by a SmoothUI component, Mudasir built a two-image layout where the cursor turns into a label with a new color on each hover.",
    handle: "@mudasirbuilds",
    href: "https://x.com/mudasirbuilds/status/2019660671076774373",
    image: "/community-marks/people/mudasir.jpg",
    outlet: "Mudasir Fayaz",
    title: "A cursor that becomes a caption",
  },
  {
    detail: "If you’re vibecoding with Claude Code, check out smoothui.dev",
    handle: "@DeyRitoja",
    href: "https://x.com/DeyRitoja/status/2099012840061378801",
    image: "/community-marks/people/rits.jpg",
    outlet: "Rits",
  },
];

const recentMentions: Mention[] = [
  {
    detail:
      "The Japanese design publication highlights SmoothUI’s CSS customization and the motion behind its photo galleries and Dynamic Island.",
    handle: "@colisscom",
    href: "https://x.com/colisscom/status/1934409787250520488",
    image: "/community-marks/people/coliss.png",
    outlet: "Coliss",
    title: "A closer look at Apple-inspired interactions",
  },
  {
    detail:
      "Nuup Sistemas recommends SmoothUI as a simple way to bring movement to React and Tailwind interfaces.",
    handle: "@NuupSistemas",
    href: "https://x.com/NuupSistemas/status/1937204208220151945",
    image: "/community-marks/people/nuup.jpeg",
    outlet: "Nuup Sistemas",
    title: "Adding motion without the complexity",
  },
  {
    detail:
      "Vibe Coding ID recommends SmoothUI to developers looking for polished, ready-to-use components on a zero budget.",
    handle: "@vibecodingid",
    href: "https://www.threads.com/@vibecodingid/post/DcBj9wQge37",
    image: "/community-marks/people/vibecodingid.jpg",
    outlet: "Vibe Coding ID",
    title: "Designing on a budget",
  },
  {
    detail:
      "A look at Dynamic Island, Face ID and slide to power off, recreated as React components in SmoothUI.",
    handle: "@globbodev",
    href: "https://www.threads.com/@globbodev/post/DfvC7OVDG4s",
    image: "/community-marks/people/globbodev.jpg",
    outlet: "globbodev",
    title: "iPhone interactions on the web",
  },
  {
    detail:
      "Brandon shows SmoothUI’s Liquid Metal shaders, cursor physics and morphing Dynamic Island in action.",
    handle: "@Monkeystiks",
    href: "https://x.com/Monkeystiks/status/2117792142525346101",
    image: "/community-marks/people/brandon.jpg",
    outlet: "Brandon Oghenejobo",
    title: "From liquid metal to cursor physics",
  },
  {
    detail:
      "A three-part thread in Korean on motion details and using MCP to assemble a landing page from SmoothUI’s hero and pricing blocks.",
    handle: "@nodagu7",
    href: "https://www.threads.com/@nodagu7/post/Dfk8jNpAYdg",
    image: "/community-marks/people/nodagu7.jpg",
    outlet: "nodagu7",
    title: "Building a landing page with MCP",
  },
  {
    detail:
      "EveryDev explains how to add animated components through the SmoothUI registry instead of writing each transition from scratch.",
    handle: "@everydev.ai",
    href: "https://www.threads.com/@everydev.ai/post/DhDc7GGG3ww",
    image: "/community-marks/people/everydev.jpg",
    outlet: "EveryDev.ai",
    title: "Installing motion with the CLI",
  },
  {
    detail:
      "Onix React highlights SmoothUI’s animated elements and how developers can customize them for their own projects.",
    handle: "@onix_react",
    href: "https://x.com/onix_react/status/2090411058070450584",
    image: "/community-marks/people/onix.jpg",
    outlet: "Onix React",
    title: "Custom interactions in React",
  },
];

const reactions = [...recentMentions, ...social];
const mentions = [
  ...featured,
  ...reactions.flatMap((post, index) => {
    const article = coverage[index];
    return article ? [post, article] : [post];
  }),
  ...coverage.slice(reactions.length),
];
const VISIBLE_COUNT = featured.length;

function MentionEntry({ detail, handle, href, image, outlet, title }: Mention) {
  const isThreads = href.startsWith("https://www.threads.com/");
  const NetworkIcon = isThreads ? IconThreads : IconXTwitter;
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
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <span className="truncate">
                {handle || "Independent coverage"}
              </span>
              {handle ? (
                <span className="inline-flex shrink-0">
                  <NetworkIcon aria-hidden="true" className="size-3" />
                  <span className="sr-only">
                    on {isThreads ? "Threads" : "X"}
                  </span>
                </span>
              ) : null}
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
        description="See what developers built with SmoothUI, which interactions caught their eye and what they recommend."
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
