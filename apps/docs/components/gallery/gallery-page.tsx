import { getCategories, getGalleryComponents } from "@docs/lib/gallery";
import { Suspense } from "react";

import { ComponentGallery } from "./component-gallery";

/**
 * Server component wrapper that fetches gallery data and passes it
 * to the client-side ComponentGallery. Used as an MDX component.
 * Suspense boundary is required for useSearchParams in the client component.
 */
export const GalleryPage = () => {
  const components = getGalleryComponents();
  const categories = getCategories();

  return (
    <Suspense fallback={<GallerySkeleton />}>
      <ComponentGallery
        categories={categories}
        components={components}
        inventoryLabel="component"
      />
    </Suspense>
  );
};

const SKELETON_PILL_IDS = ["p1", "p2", "p3", "p4", "p5", "p6"] as const;
const SKELETON_CARD_IDS = [
  "c1",
  "c2",
  "c3",
  "c4",
  "c5",
  "c6",
  "c7",
  "c8",
  "c9",
] as const;

const GallerySkeleton = () => (
  <div className="space-y-6">
    {/* Search skeleton */}
    <div className="h-10 animate-pulse rounded-lg bg-muted" />
    {/* Filter pills skeleton */}
    <div className="flex gap-2">
      {SKELETON_PILL_IDS.map((id) => (
        <div
          className="h-8 w-20 animate-pulse rounded-full bg-muted"
          key={`skeleton-pill-${id}`}
        />
      ))}
    </div>
    {/* Grid skeleton */}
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
