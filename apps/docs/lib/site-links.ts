import type { PaperScene } from "@docs/components/illustrations/library-preview";
import {
  IconBoltFill24,
  IconBookOpenFill24,
  IconBoxFill24,
  IconChartLine2Fill24,
  IconColorPaletteFill24,
  IconCompassFill24,
  IconGrid2Fill24,
  IconHeartFill24,
  IconImageFill24,
  IconLayersFill24,
  IconMediaPlayFill24,
  IconSparkleFill24,
  IconTextFill24,
  IconUserFill24,
  IconWandSparkleFill24,
  IconWindowCodeFill24,
} from "nucleo-core-fill-24";

type Icon = typeof IconBoltFill24;

export interface SiteLink {
  external?: boolean;
  href: string;
  icon: Icon;
  title: string;
}

/** An entry with an illustration and a line of text on the desktop menu. */
export interface FeaturedLink extends SiteLink {
  scene: PaperScene;
  text: string;
}

export interface SiteSection {
  featured?: readonly FeaturedLink[];
  /** Where a section without a panel goes. */
  href?: string;
  icon: Icon;
  id: string;
  more?: readonly SiteLink[];
  /** Paths that belong to the section, to mark where the visitor is. */
  paths: readonly string[];
  title: string;
}

const inCatalogue = (path: string) => (category: string) =>
  `${path}?category=${encodeURIComponent(category)}`;
const components = inCatalogue("/docs/components");
const blocks = inCatalogue("/docs/blocks");

/**
 * The site's navigation. The floating menu, the landing's mobile menu and the
 * docs drawer all read it, so an entry added here shows up in the three.
 */
export const SITE_SECTIONS: readonly SiteSection[] = [
  {
    featured: [
      {
        href: components("Text"),
        icon: IconTextFill24,
        scene: "type",
        text: "Animated typography.",
        title: "Text",
      },
      {
        href: components("AI"),
        icon: IconSparkleFill24,
        scene: "assistant",
        text: "Chat, agents and orbs.",
        title: "AI",
      },
      {
        href: components("Backgrounds"),
        icon: IconColorPaletteFill24,
        scene: "swatches",
        text: "Shaders and gradients.",
        title: "Backgrounds",
      },
      {
        href: components("Image & Gallery"),
        icon: IconImageFill24,
        scene: "tiles",
        text: "Carousels and reveals.",
        title: "Image & Gallery",
      },
      {
        href: components("3D & Tactile"),
        icon: IconBoxFill24,
        scene: "blocks",
        text: "Folds, foil and depth.",
        title: "3D & Tactile",
      },
      {
        href: components("Buttons"),
        icon: IconWandSparkleFill24,
        scene: "keycap",
        text: "Hold, copy and morph.",
        title: "Buttons",
      },
    ],
    icon: IconGrid2Fill24,
    id: "components",
    more: [
      {
        href: "/docs/components?new=1",
        icon: IconSparkleFill24,
        title: "New",
      },
      {
        href: "/docs/primitives",
        icon: IconLayersFill24,
        title: "Primitives",
      },
      { href: "/docs/charts", icon: IconChartLine2Fill24, title: "Charts" },
      {
        href: "/docs/transitions",
        icon: IconBoltFill24,
        title: "Transitions",
      },
      {
        href: "/docs/components",
        icon: IconGrid2Fill24,
        title: "All components",
      },
    ],
    paths: [
      "/docs/components",
      "/docs/primitives",
      "/docs/charts",
      "/docs/transitions",
      "/docs/technologies",
    ],
    title: "Components",
  },
  {
    featured: [
      {
        href: blocks("Hero"),
        icon: IconSparkleFill24,
        scene: "browser",
        text: "Landing page intros.",
        title: "Hero",
      },
      {
        href: blocks("Feature"),
        icon: IconGrid2Fill24,
        scene: "tiles",
        text: "Product highlights.",
        title: "Features",
      },
      {
        href: blocks("Pricing"),
        icon: IconBoxFill24,
        scene: "tag",
        text: "Plan comparisons.",
        title: "Pricing",
      },
      {
        href: blocks("Testimonial"),
        icon: IconHeartFill24,
        scene: "quotes",
        text: "Customer quotes.",
        title: "Testimonials",
      },
      {
        href: blocks("FAQs"),
        icon: IconTextFill24,
        scene: "disclosure",
        text: "Common questions.",
        title: "FAQs",
      },
      {
        href: blocks("CTA"),
        icon: IconBoltFill24,
        scene: "pointer",
        text: "Signups and demos.",
        title: "Call to action",
      },
    ],
    icon: IconBoltFill24,
    id: "blocks",
    more: [
      { href: blocks("Footer"), icon: IconLayersFill24, title: "Footer" },
      {
        href: blocks("Logo Clouds"),
        icon: IconWindowCodeFill24,
        title: "Logo clouds",
      },
      { href: blocks("Stats"), icon: IconChartLine2Fill24, title: "Stats" },
      { href: blocks("Team Sections"), icon: IconUserFill24, title: "Team" },
      { href: "/docs/blocks", icon: IconGrid2Fill24, title: "All blocks" },
    ],
    paths: ["/docs/blocks"],
    title: "Blocks",
  },
  {
    href: "/docs/templates",
    icon: IconWindowCodeFill24,
    id: "templates",
    paths: ["/docs/templates"],
    title: "Templates",
  },
  {
    href: "/sounds",
    icon: IconMediaPlayFill24,
    id: "sounds",
    paths: ["/sounds"],
    title: "Sounds",
  },
  {
    featured: [
      {
        href: "/docs/guides",
        icon: IconBookOpenFill24,
        scene: "tray",
        text: "Setup, motion and AI.",
        title: "Guides",
      },
      {
        href: "/themes",
        icon: IconColorPaletteFill24,
        scene: "swatches",
        text: "Color palettes.",
        title: "Themes",
      },
      {
        href: "/playground",
        icon: IconWandSparkleFill24,
        scene: "components",
        text: "Try them live.",
        title: "Playground",
      },
      {
        href: "/blog",
        icon: IconTextFill24,
        scene: "journal",
        text: "Tutorials and notes.",
        title: "Blog",
      },
    ],
    icon: IconCompassFill24,
    id: "resources",
    more: [
      {
        href: "/docs/guides/changelog",
        icon: IconBoltFill24,
        title: "Changelog",
      },
      {
        external: true,
        href: "https://ui-craft.smoothui.dev",
        icon: IconWandSparkleFill24,
        title: "Skills",
      },
      {
        href: "/docs/guides/sponsors",
        icon: IconHeartFill24,
        title: "Sponsors",
      },
    ],
    paths: ["/docs/guides", "/blog", "/themes", "/playground"],
    title: "Resources",
  },
];

/** Pages outside the docs, which the docs drawer adds on small screens. */
export const SITE_PAGES: readonly SiteLink[] = SITE_SECTIONS.flatMap(
  ({ featured = [], href, icon, more = [], title }) => [
    ...(href ? [{ href, icon, title }] : []),
    ...featured,
    ...more,
  ],
).filter(({ external, href }) => !(external || href.startsWith("/docs")));

export const externalProps = (link: { external?: boolean }) =>
  link.external
    ? ({ rel: "noopener noreferrer", target: "_blank" } as const)
    : {};
