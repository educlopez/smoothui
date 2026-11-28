"use client";

import type { TemplateMeta } from "@docs/lib/templates-gallery";
import Image from "next/image";

import { DocsCatalogueTile } from "./docs-catalogue-tile";
import { MasonryGrid } from "./masonry-grid";
import { TEMPLATE_SHOTS } from "./template-shots";

export interface TemplateGalleryProps {
  templates: TemplateMeta[];
}

/**
 * The templates index.
 *
 * Same masonry as blocks and components, so the three catalogues read as one
 * site. With a single template it is a single card — the layout is right for
 * whatever lands next rather than something to rewrite then.
 */
export const TemplateGallery = ({ templates }: TemplateGalleryProps) => {
  const tiles = templates.map((template) => {
    const cover = TEMPLATE_SHOTS[template.installer]?.find(
      (shot) => !shot.narrow
    );

    return {
      key: template.slug,
      node: (
        <DocsCatalogueTile href={template.href} title={template.title}>
          {cover && (
            <Image
              alt=""
              className="w-full"
              placeholder="blur"
              sizes="(min-width: 1024px) 50vw, 100vw"
              src={cover.image}
            />
          )}
        </DocsCatalogueTile>
      ),
    };
  });

  return (
    <MasonryGrid className="not-prose" gap={8} maxColumns={2} tiles={tiles} />
  );
};
