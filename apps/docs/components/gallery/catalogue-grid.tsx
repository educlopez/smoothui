"use client";

import { type ReactNode, useRef } from "react";
import { CATALOGUE_FRAME_RADIUS } from "./catalogue-preview-card";
import { useGridReflow } from "./use-grid-reflow";

export type CatalogueColumns = 2 | 3;

const COLUMNS: Record<CatalogueColumns, string> = {
  2: "@2xl:grid-cols-2",
  3: "@2xl:grid-cols-2 @5xl:grid-cols-3",
};

/** Equal cards in reading order, so "newest first" reads left to right. */
export function CatalogueGrid({
  children,
  columns = 3,
}: {
  children: ReactNode;
  columns?: CatalogueColumns;
}) {
  const ref = useRef<HTMLUListElement>(null);
  useGridReflow(ref);
  return (
    <div className="@container">
      <ul
        className={`m-0 grid list-none grid-cols-1 gap-4 p-0 ${COLUMNS[columns]}`}
        ref={ref}
      >
        {children}
      </ul>
    </div>
  );
}

const SKELETON_IDS = ["a", "b", "c", "d", "e", "f", "g", "h", "i"] as const;

export function CatalogueSkeleton() {
  return (
    <div className="not-prose space-y-4">
      <div className="h-10 rounded-xl bg-muted motion-safe:animate-pulse" />
      <CatalogueGrid>
        {SKELETON_IDS.map((id) => (
          <li
            className="rounded-3xl border border-border bg-card p-1 pb-11"
            key={id}
          >
            <div
              className={`aspect-[4/3] bg-muted motion-safe:animate-pulse ${CATALOGUE_FRAME_RADIUS}`}
            />
          </li>
        ))}
      </CatalogueGrid>
    </div>
  );
}
