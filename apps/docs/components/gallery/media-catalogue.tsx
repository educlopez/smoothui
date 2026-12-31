import clipSlugs from "@docs/lib/gallery-clips.json";
import { CatalogueGrid } from "./catalogue-grid";
import { CataloguePreviewSurface } from "./catalogue-preview-card";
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
      <div className="not-prose">
        <CatalogueGrid>
          {entries.map(({ href, slug, title }) => (
            <li className="min-w-0" key={slug}>
              {MOTION_CLIPS.has(slug) ? (
                <MotionPreviewCard href={href} slug={slug} title={title} />
              ) : (
                <CataloguePreviewSurface href={href} title={title} />
              )}
            </li>
          ))}
        </CatalogueGrid>
      </div>
    </MotionPreviewProvider>
  );
}
