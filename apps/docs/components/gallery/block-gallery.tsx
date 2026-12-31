"use client";

import type { BlockMeta } from "@docs/lib/blocks-gallery";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { type CatalogueColumns, CatalogueGrid } from "./catalogue-grid";
import {
  CatalogueTabs,
  CatalogueToolbar,
  DensityToggle,
} from "./catalogue-toolbar";
import { ShowcasePreviewCard } from "./showcase-preview-card";

interface BlockGalleryProps {
  blocks: BlockMeta[];
}

/**
 * The blocks index. The type filter lives in the URL, so the menu can link to
 * one. The fallback is the whole list: reading the URL waits for the browser,
 * and this way every card is still in the server-rendered HTML.
 */
export const BlockGallery = ({ blocks }: BlockGalleryProps) => (
  <Suspense fallback={<BlockList blocks={blocks} category={null} />}>
    <FilteredBlocks blocks={blocks} />
  </Suspense>
);

function FilteredBlocks({ blocks }: BlockGalleryProps) {
  const pathname = usePathname();
  const requested = useSearchParams().get("category");
  const known = blocks.some(({ category }) => category === requested);
  return (
    <BlockList
      blocks={blocks}
      category={known ? requested : null}
      onCategoryChange={(next) =>
        window.history.replaceState(
          null,
          "",
          next
            ? `${pathname}?${new URLSearchParams({ category: next })}`
            : pathname,
        )
      }
    />
  );
}

const ignore = () => undefined;

function BlockList({
  blocks,
  category,
  onCategoryChange = ignore,
}: BlockGalleryProps & {
  category: string | null;
  onCategoryChange?: (category: string | null) => void;
}) {
  const [columns, setColumns] = useState<CatalogueColumns>(3);
  const categories = Array.from(
    new Set(blocks.map((block) => block.category)),
  ).sort();
  const visible = blocks.filter(
    (block) => !category || block.category === category,
  );

  return (
    <div className="not-prose space-y-4" data-block-showcase="">
      <CatalogueToolbar>
        <CatalogueTabs
          active={category}
          label="Block categories"
          onChange={onCategoryChange}
          tabs={[
            { id: null, label: "All" },
            ...categories.map((name) => ({ id: name, label: name })),
          ]}
        />
        <DensityToggle onChange={setColumns} value={columns} />
      </CatalogueToolbar>
      <CatalogueGrid columns={columns}>
        {visible.map(({ slug, ...block }) => (
          <li className="min-w-0" key={slug}>
            <ShowcasePreviewCard {...block} id={slug} />
          </li>
        ))}
      </CatalogueGrid>
    </div>
  );
}
