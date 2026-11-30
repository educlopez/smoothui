import clipSlugs from "@docs/lib/gallery-clips.json";
import {
  CATALOGUE_PREVIEW_FRAME,
  CataloguePreviewSurface,
} from "./catalogue-preview-card";
import { MasonryGrid } from "./masonry-grid";
import {
  MotionPreviewCard,
  MotionPreviewProvider,
} from "./motion-preview-card";

export interface MediaCatalogueItem {
  href: string;
  slug: string;
  title: string;
}

const MOTION_CLIPS = new Set(clipSlugs);

export function MediaCatalogue({ entries }: { entries: MediaCatalogueItem[] }) {
  return (
    <MotionPreviewProvider>
      <MasonryGrid
        className="not-prose"
        gap={12}
        maxColumns={3}
        minColumnWidth={265}
        tiles={entries.map(({ href, slug, title }) => ({
          frame: CATALOGUE_PREVIEW_FRAME,
          key: slug,
          node: MOTION_CLIPS.has(slug) ? (
            <MotionPreviewCard href={href} slug={slug} title={title} />
          ) : (
            <CataloguePreviewSurface
              hasPoster={false}
              href={href}
              title={title}
            />
          ),
        }))}
      />
    </MotionPreviewProvider>
  );
}
