import {
  getGalleryPrimitives,
  getPrimitiveCategories,
} from "@docs/lib/gallery";
import { Suspense } from "react";

import { CatalogueSkeleton } from "./catalogue-grid";
import { ComponentGallery } from "./component-gallery";

/**
 * Server wrapper for the primitives index gallery.
 * Reuses the component gallery chrome; posters are keyed by slug.
 */
export const PrimitivesGalleryPage = () => (
  <Suspense fallback={<CatalogueSkeleton />}>
    <ComponentGallery
      categories={getPrimitiveCategories()}
      components={getGalleryPrimitives()}
    />
  </Suspense>
);
