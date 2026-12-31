import {
  type Technology,
  usesTechnology,
} from "@docs/lib/component-technologies";
import {
  getCategories,
  getChartCategories,
  getGalleryCharts,
  getGalleryComponents,
  newestFirst,
} from "@docs/lib/gallery";
import { Suspense } from "react";

import { CatalogueSkeleton } from "./catalogue-grid";
import { ComponentGallery } from "./component-gallery";
import { LibraryShowcase } from "./libraries/showcase";
import { elementSource, librarySources } from "./libraries/sources";
import { TransitionPlayground } from "./transition-playground";

const collections = {
  libraries: {
    Elements: ["element-flow", "tidal-gauge"],
    Light: ["prism-beam", "border-beam"],
    Liquid: ["liquid-cluster", "gooey-filter", "gooey-popover"],
    Metal: [
      "alloy-surface",
      "liquid-metal",
      "holographic-foil",
      "emboss-surface",
    ],
    Optics: ["lenticular-print", "paper-fan"],
    Voice: ["ai-orb-face", "siri-orb"],
    Waves: [
      "wave-shift",
      "warped-circle-transition",
      "organic-merge-transition",
    ],
  },
  transitions: {
    Feedback: [
      "digit-roll",
      "number-flow",
      "count-badge",
      "button-copy",
      "morph-icon",
      "content-skeleton",
      "animated-avatar-group",
      "photo-stack",
      "animated-list",
      "price-flow",
    ],
    Interface: [
      "motion-switch",
      "swap-panel",
      "morph-surface",
      "expandable-cards",
      "dynamic-island",
      "folder-reveal",
      "gooey-popover",
      "morph-toggle",
      "theme-toggle",
    ],
    Text: [
      "fade-through",
      "text-morph",
      "per-word-crossfade",
      "line-by-line-slide",
      "short-slide-down",
      "short-slide-right",
      "shared-axis-x",
      "shared-axis-y",
      "shared-axis-z",
      "mask-reveal-up",
      "micro-scale-fade",
      "scale-down-fade",
      "stagger-from-center",
      "stagger-from-edges",
      "soft-blur-in",
      "spring-scale-in",
      "blur-out-up",
    ],
    Visual: ["wave-shift"],
  },
};

/**
 * Server component wrapper that fetches gallery data and passes it
 * to the client-side ComponentGallery. Used as an MDX component.
 * Suspense boundary is required for useSearchParams in the client component.
 */
export const GalleryPage = ({
  collection,
  technology,
}: {
  collection?: keyof typeof collections;
  technology?: Technology;
}) => {
  // Technology pages list charts too: a chart is a component in its own section.
  const all = [
    ...getGalleryComponents(),
    ...(technology ? getGalleryCharts() : []),
  ].filter((item) => !technology || usesTechnology(item.slug, technology));
  const groups = collection && collections[collection];
  const categories = groups
    ? Object.keys(groups)
    : [...getCategories(), ...(technology ? getChartCategories() : [])].filter(
        (name) => all.some((item) => item.category === name),
      );
  const components = groups
    ? Object.entries(groups).flatMap(([category, slugs]) =>
        all
          .filter(
            (item) =>
              slugs.includes(item.slug) ||
              (category === "Visual" &&
                item.category === "Transitions" &&
                item.slug !== "motion-switch"),
          )
          .map((item) => ({ ...item, category })),
      )
    : all;

  const gallery = (
    <ComponentGallery
      technology={technology}
      browseCategories={!collection}
      categories={categories}
      components={newestFirst(components)}
      inventoryLabel="component"
    />
  );
  let content = gallery;
  if (collection === "transitions") {
    content = (
      <TransitionPlayground
        total={components.length}
        elementSource={elementSource()}
      >
        {gallery}
      </TransitionPlayground>
    );
  } else if (collection === "libraries") {
    content = (
      <LibraryShowcase sources={librarySources()} total={components.length}>
        {gallery}
      </LibraryShowcase>
    );
  }
  return <Suspense fallback={<CatalogueSkeleton />}>{content}</Suspense>;
};
