"use client";

import { GalleryPreview } from "@docs/components/gallery/gallery-preview";
import { SectionHeader } from "@docs/components/landing/section-header";
import { Button } from "@docs/components/smoothbutton";
import { docsHrefForSlug } from "@docs/lib/docs-href";
import Tabs, {
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
} from "@repo/smoothui/components/tabs";
import Link from "next/link";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";
import { ShowcaseDemo } from "./showcase-demo";

const SHELVES = ["All", "Interface", "Data", "Media"] as const;
type Shelf = (typeof SHELVES)[number];

interface ShowcaseItem {
  group: Exclude<Shelf, "All">;
  name: string;
  slug: string;
}

const SHOWCASE_COMPONENTS: ShowcaseItem[] = [
  { group: "Interface", name: "Dynamic Island", slug: "dynamic-island" },
  { group: "Interface", name: "Dialog", slug: "dialog" },
  { group: "Data", name: "Barcode Scan", slug: "barcode-scan" },
  { group: "Data", name: "Number Flow", slug: "number-flow" },
  { group: "Media", name: "Phototab", slug: "phototab" },
  { group: "Media", name: "Meadow Type", slug: "meadow-type" },
  {
    group: "Interface",
    name: "User Account Avatar",
    slug: "user-account-avatar",
  },
  {
    group: "Media",
    name: "Scrollable Card Stack",
    slug: "scrollable-card-stack",
  },
  { group: "Interface", name: "Field Passport", slug: "field-passport" },
  { group: "Media", name: "Apricot Veil", slug: "apricot-veil" },
  {
    group: "Data",
    name: "Image Metadata Preview",
    slug: "image-metadata-preview",
  },
  { group: "Interface", name: "Invoice Pleat", slug: "invoice-pleat" },
  { group: "Interface", name: "Power Off Slide", slug: "power-off-slide" },
  { group: "Interface", name: "Gel Type", slug: "gel-type" },
];

const INTERACTIVE_DEMOS = new Set([
  "dynamic-island",
  "user-account-avatar",
  "number-flow",
  "image-metadata-preview",
  "field-passport",
  "invoice-pleat",
  "power-off-slide",
  "apricot-veil",
  "barcode-scan",
  "gel-type",
  "meadow-type",
]);

function PreviewGrid({ shelf }: { shelf: Shelf }) {
  const items = SHOWCASE_COMPONENTS.filter(
    ({ group }) => shelf === "All" || shelf === group,
  );
  return (
    <div className="columns-1 gap-3 md:columns-2 lg:columns-3">
      {items.map(({ name, slug }) => (
        <div
          className="group relative mb-3 break-inside-avoid rounded-2xl border border-border bg-card focus-within:z-20 hover:z-20 [&>figure]:bg-transparent"
          data-showcase={slug}
          key={slug}
        >
          <GalleryPreview
            interactive
            poster={`/catalogue/${slug}.webp`}
            slug={slug}
            title={name}
          >
            {INTERACTIVE_DEMOS.has(slug) ? <ShowcaseDemo slug={slug} /> : null}
          </GalleryPreview>
          <Link
            aria-label={`View ${name} documentation`}
            className="focus-ring state-transition absolute top-2 right-2 z-30 flex size-10 items-center justify-center rounded-full border border-border bg-background text-foreground outline-none hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
            href={docsHrefForSlug(slug) ?? "/docs/components"}
          >
            <IconArrowUpRightFill24 aria-hidden className="size-4" />
          </Link>
        </div>
      ))}
    </div>
  );
}

export function ComponentsSlideshow() {
  return (
    <section className="relative bg-background px-8 py-24 transition">
      <Tabs defaultValue="All">
        <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <SectionHeader
            align="left"
            description="Try the same components you can install. Open any demo’s docs to get the source and see how to use it."
            title="What you see is what you install"
          />
          <TabsList
            aria-label="Filter interactive previews"
            className="max-w-full gap-0 self-start lg:shrink-0"
            variant="pill"
          >
            {SHELVES.map((name) => (
              <TabsTab
                className="min-h-10 px-2.5 sm:px-4"
                key={name}
                value={name}
              >
                {name}
              </TabsTab>
            ))}
            <TabsIndicator className="transition-[transform,width,height] duration-200 ease-out motion-reduce:transition-none" />
          </TabsList>
        </div>
        {SHELVES.map((name) => (
          <TabsPanel className="text-foreground" key={name} value={name}>
            <PreviewGrid shelf={name} />
          </TabsPanel>
        ))}
      </Tabs>
      <div className="mx-auto mt-8 flex justify-center">
        <Button asChild size="lg" variant="outline">
          <Link href="/docs/components">
            <span className="flex items-center gap-1">
              <span>View all components</span>
            </span>
            <svg
              aria-hidden="true"
              className="-mx-1.5 size-5 shrink-0 text-muted-foreground"
              fill="none"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8.333 13.333 11.667 10 8.333 6.667"
                stroke="currentColor"
                strokeLinecap="square"
                strokeWidth="1.25"
              />
            </svg>
          </Link>
        </Button>
      </div>
    </section>
  );
}
