"use client";

import { useComponentChanges } from "@docs/components/component-browser";
import { matchesView, views } from "@docs/lib/component-filters";
import {
  type Technology,
  technologies,
  technologyPath,
} from "@docs/lib/component-technologies";
import type { GalleryComponentMeta } from "@docs/lib/gallery";
import clipSlugs from "@docs/lib/gallery-clips.json";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import {
  CATALOGUE_PREVIEW_FRAME,
  CataloguePosterCard,
} from "./catalogue-preview-card";
import { COMPONENT_SHOTS } from "./component-shots";
import { FilterBar } from "./filter-bar";
import { MasonryGrid } from "./masonry-grid";
import {
  MotionPreviewCard,
  MotionPreviewProvider,
} from "./motion-preview-card";

export interface ComponentGalleryProps {
  browseCategories?: boolean;
  categories: string[];
  components: GalleryComponentMeta[];
  inventoryLabel?: "primitive" | "component" | "chart";
  technology?: Technology;
}

const FIRST_SCREEN = 4;
const MOTION_CLIPS = new Set(clipSlugs);
const previousCategories = new Map([
  ["Patterns", "Interface"],
  ["Others", "Interface"],
  ["Button", "Buttons"],
  ["Libraries", "Materials"],
  ["Surfaces & Shaders", "Materials"],
  ["Media & Gallery", "Image & Gallery"],
  ["Pointer", "Cursor"],
  ["Experiments", "3D & Tactile"],
]);

export const ComponentGallery = ({
  technology,
  browseCategories = false,
  components,
  categories,
  inventoryLabel = "primitive",
}: ComponentGalleryProps) => {
  const changes = useComponentChanges();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [activeCategory, setActiveCategory] = useState<string | null>(() => {
    const category = searchParams.get("category");
    if (!(category && browseCategories)) {
      return category;
    }
    return categories.includes(category) || views.includes(category)
      ? category
      : (previousCategories.get(category) ?? null);
  });
  const counts = useMemo(() => {
    if (!browseCategories) {
      return;
    }
    const totals = new Map<string, number>();
    for (const { category } of components) {
      totals.set(category, (totals.get(category) ?? 0) + 1);
    }
    for (const view of views) {
      totals.set(
        view,
        components.filter((c) =>
          matchesView({ ...c, change: changes.get(c.slug) }, view),
        ).length,
      );
    }
    return totals;
  }, [browseCategories, components, changes]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");

  const syncUrl = useCallback(
    (category: string | null, query: string) => {
      const params = new URLSearchParams();
      if (category) {
        params.set("category", category);
      }
      if (query) {
        params.set("q", query);
      }
      const search = params.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname],
  );

  const handleCategoryChange = useCallback(
    (category: string | null) => {
      setActiveCategory(category);
      syncUrl(category, searchQuery);
    },
    [syncUrl, searchQuery],
  );

  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);
      syncUrl(activeCategory, query);
    },
    [syncUrl, activeCategory],
  );

  const filteredComponents = useMemo(() => {
    let result = components;

    if (activeCategory) {
      result = result.filter((c) =>
        browseCategories
          ? matchesView({ ...c, change: changes.get(c.slug) }, activeCategory)
          : c.category === activeCategory,
      );
    }

    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(lowerQuery) ||
          c.description.toLowerCase().includes(lowerQuery) ||
          c.slug.toLowerCase().includes(lowerQuery) ||
          c.category.toLowerCase().includes(lowerQuery),
      );
    }

    return result;
  }, [components, activeCategory, searchQuery, changes, browseCategories]);

  const tiles = useMemo(
    () =>
      filteredComponents.map((component, index) => {
        const shot = COMPONENT_SHOTS[component.slug];
        const priority = index < FIRST_SCREEN;
        return {
          frame: CATALOGUE_PREVIEW_FRAME,
          key: component.slug,
          node:
            MOTION_CLIPS.has(component.slug) &&
            component.status !== "planned" ? (
              <MotionPreviewCard
                href={component.href}
                priority={priority}
                slug={component.slug}
                title={component.title}
              />
            ) : (
              <CataloguePosterCard
                component={component}
                priority={priority}
                shot={shot}
              />
            ),
        };
      }),
    [filteredComponents],
  );

  return (
    <div className="not-prose space-y-6">
      {browseCategories ? (
        <nav
          aria-label="Filter by technology"
          className="flex flex-wrap items-center gap-1"
        >
          {[{ id: null, label: "All technologies" }, ...technologies].map(
            ({ id, label }) => {
              const active = (technology ?? null) === id;
              const params = new URLSearchParams();
              if (activeCategory) {
                params.set("category", activeCategory);
              }
              if (searchQuery) {
                params.set("q", searchQuery);
              }
              return (
                <Link
                  key={label}
                  prefetch={false}
                  href={{
                    pathname: id ? technologyPath(id) : "/docs/components",
                    query: params.toString(),
                  }}
                  aria-current={active ? "page" : undefined}
                  className="focus-ring state-transition inline-flex min-h-10 items-center rounded-lg px-3 font-medium text-muted-foreground text-sm outline-none hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                >
                  {label}
                </Link>
              );
            },
          )}
        </nav>
      ) : null}
      <FilterBar
        counts={counts}
        activeCategory={activeCategory}
        categories={
          browseCategories
            ? [...views.filter((view) => counts?.get(view)), ...categories]
            : categories
        }
        onCategoryChange={handleCategoryChange}
        onSearchChange={handleSearchChange}
        searchQuery={searchQuery}
      />

      <p aria-live="polite" className="text-muted-foreground text-sm">
        {filteredComponents.length} {inventoryLabel}
        {filteredComponents.length === 1 ? "" : "s"}
        {activeCategory ? ` in ${activeCategory}` : ""}
        {searchQuery ? ` matching "${searchQuery}"` : ""}
        {filteredComponents.some((c) => c.status === "planned")
          ? ` · ${filteredComponents.filter((c) => c.status === "planned").length} coming soon`
          : ""}
      </p>

      {filteredComponents.length > 0 ? (
        <MotionPreviewProvider>
          <MasonryGrid
            gap={12}
            maxColumns={3}
            minColumnWidth={265}
            tiles={tiles}
          />
        </MotionPreviewProvider>
      ) : (
        <EmptyState
          hasFilters={Boolean(activeCategory || searchQuery)}
          onClearFilters={() => {
            setActiveCategory(null);
            setSearchQuery("");
            syncUrl(null, "");
          }}
        />
      )}
    </div>
  );
};

interface EmptyStateProps {
  hasFilters: boolean;
  onClearFilters: () => void;
}

const EmptyState = ({ hasFilters, onClearFilters }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center rounded-lg border border-border border-dashed py-16 text-center">
    <p className="font-medium text-foreground text-sm">No components found</p>
    <p className="mt-1 text-muted-foreground text-xs">
      {hasFilters
        ? "Try adjusting your filters or search query."
        : "No components are available yet."}
    </p>
    {hasFilters ? (
      <SmoothButton
        className="mt-4"
        onClick={onClearFilters}
        size="sm"
        variant="outline"
      >
        Clear filters
      </SmoothButton>
    ) : null}
  </div>
);
