import {
  getGalleryPrimitives,
  getPrimitiveCategories,
} from "@docs/lib/gallery";
import { Suspense } from "react";

import { ComponentGallery } from "./component-gallery";

/**
 * Server wrapper for the primitives index gallery.
 * Reuses the component gallery chrome; posters are keyed by slug.
 */
export const PrimitivesGalleryPage = () => {
  const primitives = getGalleryPrimitives();
  const categories = getPrimitiveCategories();

  return (
    <Suspense fallback={<GallerySkeleton />}>
      <ComponentGallery categories={categories} components={primitives} />
    </Suspense>
  );
};

const SKELETON_PILL_IDS = ["p1", "p2", "p3", "p4"] as const;
const SKELETON_CARD_IDS = ["c1", "c2", "c3", "c4", "c5", "c6"] as const;

const GallerySkeleton = () => (
  <div className="space-y-6">
    <div className="h-10 animate-pulse rounded-lg bg-muted" />
    <div className="flex gap-2">
      {SKELETON_PILL_IDS.map((id) => (
        <div
          className="h-8 w-20 animate-pulse rounded-full bg-muted"
          key={`skeleton-pill-${id}`}
        />
      ))}
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SKELETON_CARD_IDS.map((id) => (
        <div
          className="h-[320px] animate-pulse rounded-lg bg-muted"
          key={`skeleton-card-${id}`}
        />
      ))}
    </div>
  </div>
);
