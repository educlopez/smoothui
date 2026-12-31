import { getChartCategories, getGalleryCharts } from "@docs/lib/gallery";
import { Suspense } from "react";

import { CatalogueSkeleton } from "./catalogue-grid";
import { ComponentGallery } from "./component-gallery";

/**
 * Server wrapper for the /docs/charts index. Charts share the component card,
 * poster and clip pipeline, all keyed by slug; only the grouping differs.
 */
export const ChartsGalleryPage = () => (
  <Suspense fallback={<CatalogueSkeleton />}>
    <ComponentGallery
      categories={getChartCategories()}
      components={getGalleryCharts()}
      inventoryLabel="chart"
    />
  </Suspense>
);
