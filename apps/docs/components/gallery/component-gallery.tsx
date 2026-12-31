"use client";

import { useComponentChanges } from "@docs/components/component-browser";
import { matchesQuery, matchesView, views } from "@docs/lib/component-filters";
import {
  type Technology,
  technologies,
  usesTechnology,
} from "@docs/lib/component-technologies";
import type { GalleryComponentMeta } from "@docs/lib/gallery";
import clipSlugs from "@docs/lib/gallery-clips.json";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { DURATION_INSTANT, EASE_OUT } from "@repo/smoothui/lib/animation";
import { motion, useReducedMotion } from "motion/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { CatalogueGrid } from "./catalogue-grid";
import { CataloguePosterCard } from "./catalogue-preview-card";
import {
  CatalogueControls,
  CatalogueSearch,
  CatalogueTabs,
  CatalogueToolbar,
  CategoryMenu,
  DensityToggle,
  NewToggle,
  SortMenu,
} from "./catalogue-toolbar";
import { COMPONENT_SHOTS } from "./component-shots";
import {
  MotionPreviewCard,
  MotionPreviewProvider,
} from "./motion-preview-card";

export interface ComponentGalleryProps {
  browseCategories?: boolean;
  categories: string[];
  /** Newest first; the gallery keeps this order unless the visitor sorts. */
  components: GalleryComponentMeta[];
  inventoryLabel?: "primitive" | "component" | "chart";
  technology?: Technology;
}

const FIRST_SCREEN = 6;
const FADE = { duration: 0.2, ease: EASE_OUT };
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
  const reduceMotion = useReducedMotion();
  const changes = useComponentChanges();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requested = searchParams.get("category");
  let category = requested;
  if (requested && browseCategories && !categories.includes(requested)) {
    category = views.includes(requested)
      ? requested
      : (previousCategories.get(requested) ?? null);
  }
  // A technology page already lists one technology, so it has no such filter.
  const filtersTechnology = browseCategories && !technology;
  const activeTechnology = filtersTechnology
    ? (technologies.find(({ id }) => id === searchParams.get("tech"))?.id ??
      null)
    : null;
  const query = searchParams.get("q") ?? "";
  const onlyNew = searchParams.has("new");
  const sort = searchParams.get("sort") === "name" ? "name" : "newest";
  const columns = searchParams.get("columns") === "2" ? 2 : 3;

  // The URL is the only state. `replaceState` keeps `useSearchParams` in step
  // without asking the server for the page again.
  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    window.history.replaceState(
      null,
      "",
      next.size > 0 ? `${pathname}?${next}` : pathname,
    );
  };
  const clearFilters = () =>
    setParams({ category: null, new: null, q: null, tech: null });

  const inTechnology = useMemo(
    () =>
      activeTechnology
        ? components.filter(({ slug }) =>
            usesTechnology(slug, activeTechnology),
          )
        : components,
    [components, activeTechnology],
  );

  const counts = useMemo(() => {
    const totals = new Map<string, number>();
    for (const item of inTechnology) {
      totals.set(item.category, (totals.get(item.category) ?? 0) + 1);
    }
    for (const view of views) {
      totals.set(
        view,
        inTechnology.filter((item) =>
          matchesView({ ...item, change: changes.get(item.slug) }, view),
        ).length,
      );
    }
    return totals;
  }, [inTechnology, changes]);

  const visible = useMemo(() => {
    const matches = inTechnology.filter((item) => {
      const change = changes.get(item.slug);
      return (
        matchesView({ ...item, change }, category) &&
        (!onlyNew || change === "New") &&
        matchesQuery(
          [item.title, item.description, item.slug, item.category],
          query,
        )
      );
    });
    return sort === "name"
      ? [...matches].sort((a, b) => a.title.localeCompare(b.title))
      : matches;
  }, [inTechnology, changes, category, onlyNew, query, sort]);

  // Kept while any entry is new, so the bar does not shift between filters.
  const hasNew = components.some(({ slug }) => changes.get(slug) === "New");
  return (
    <div className="not-prose space-y-4">
      <CatalogueToolbar>
        {filtersTechnology ? (
          <CatalogueTabs
            active={activeTechnology}
            label="Filter by technology"
            onChange={(id) => setParams({ tech: id })}
            tabs={[{ id: null, label: "All" }, ...technologies]}
          />
        ) : null}
        {browseCategories ? null : (
          <CatalogueTabs
            active={category}
            label="Filter by category"
            onChange={(id) => setParams({ category: id })}
            tabs={[
              { id: null, label: "All" },
              ...categories.map((name) => ({ id: name, label: name })),
            ]}
          />
        )}
        <CatalogueControls>
          <CatalogueSearch
            label={`Search ${inventoryLabel}s`}
            onChange={(value) => setParams({ q: value })}
            value={query}
          />
          {hasNew ? (
            <NewToggle
              count={counts.get("New") ?? 0}
              onChange={(pressed) => setParams({ new: pressed ? "1" : null })}
              pressed={onlyNew}
            />
          ) : null}
          {browseCategories ? (
            <CategoryMenu
              active={category}
              categories={[
                ...views.filter((view) => view !== "New"),
                ...categories,
              ].filter((name) => name === category || counts.get(name))}
              counts={counts}
              onChange={(value) => setParams({ category: value })}
            />
          ) : null}
          <SortMenu
            onChange={(value) =>
              setParams({ sort: value === "name" ? value : null })
            }
            value={sort}
          />
        </CatalogueControls>
        <DensityToggle
          onChange={(value) => setParams({ columns: value === 2 ? "2" : null })}
          value={columns}
        />
      </CatalogueToolbar>

      <p aria-live="polite" className="sr-only">
        {visible.length} {inventoryLabel}
        {visible.length === 1 ? "" : "s"}
      </p>

      <MotionPreviewProvider>
        <CatalogueGrid columns={columns}>
          {visible.map((component, index) => {
            const change = changes.get(component.slug);
            const priority = index < FIRST_SCREEN;
            return (
              <li className="min-w-0" key={component.slug}>
                {MOTION_CLIPS.has(component.slug) &&
                component.status !== "planned" ? (
                  <MotionPreviewCard
                    change={change}
                    href={component.href}
                    meta={component.category}
                    priority={priority}
                    slug={component.slug}
                    title={component.title}
                  />
                ) : (
                  <CataloguePosterCard
                    change={change}
                    component={component}
                    priority={priority}
                    shot={COMPONENT_SHOTS[component.slug]}
                  />
                )}
              </li>
            );
          })}
        </CatalogueGrid>
      </MotionPreviewProvider>
      {visible.length === 0 ? (
        <motion.div
          animate={{ opacity: 1 }}
          initial={{ opacity: 0 }}
          transition={reduceMotion ? DURATION_INSTANT : FADE}
          className="flex flex-col items-center justify-center rounded-3xl border border-border border-dashed py-16 text-center"
        >
          <p className="font-medium text-foreground text-sm">
            No {inventoryLabel}s found
          </p>
          <SmoothButton
            className="mt-4"
            onClick={clearFilters}
            size="sm"
            variant="outline"
          >
            Clear filters
          </SmoothButton>
        </motion.div>
      ) : null}
    </div>
  );
};
