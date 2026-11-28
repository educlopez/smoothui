"use client";

import type { BlockCategoryMeta } from "@docs/lib/blocks-gallery";
import Image, { type StaticImageData } from "next/image";

import ctaCover from "./covers/cta.webp";
import faqsCover from "./covers/faqs.webp";
import featuresCover from "./covers/features.webp";
import footerCover from "./covers/footer.webp";
import heroCover from "./covers/hero.webp";
import logoCloudsCover from "./covers/logo-clouds.webp";
import pricingCover from "./covers/pricing.webp";
import statsCover from "./covers/stats.webp";
import teamCover from "./covers/team-sections.webp";
import testimonialCover from "./covers/testimonial.webp";
import { DocsCatalogueTile } from "./docs-catalogue-tile";
import { MasonryGrid } from "./masonry-grid";

export interface BlockGalleryProps {
  categories: BlockCategoryMeta[];
}

/**
 * Cover art, one per category.
 *
 * Stills rather than live demos: a block is a full-width page section, and
 * scaling one into a card column squashed it past the point of telling you
 * anything. A screenshot is cropped to what the block actually looks like, and
 * each keeps its own proportions — a logo cloud is a strip, a hero is most of a
 * page — which is what gives the masonry its rhythm.
 */
const COVERS: Record<string, StaticImageData> = {
  cta: ctaCover,
  faqs: faqsCover,
  features: featuresCover,
  footer: footerCover,
  hero: heroCover,
  "logo-clouds": logoCloudsCover,
  pricing: pricingCover,
  stats: statsCover,
  "team-sections": teamCover,
  testimonial: testimonialCover,
};

/**
 * The blocks index: one card per category, led by a real block from it.
 */
export const BlockGallery = ({ categories }: BlockGalleryProps) => {
  const tiles = categories.map((category) => {
    const cover = COVERS[category.slug];

    return {
      key: category.slug,
      node: (
        <DocsCatalogueTile
          href={category.href}
          label={`${category.title}, ${category.count} blocks`}
          title={category.title}
        >
          {cover ? (
            <Image
              alt=""
              className="w-full"
              placeholder="blur"
              sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
              src={cover}
            />
          ) : null}
        </DocsCatalogueTile>
      ),
    };
  });

  return (
    <MasonryGrid className="not-prose" gap={8} maxColumns={3} tiles={tiles} />
  );
};
