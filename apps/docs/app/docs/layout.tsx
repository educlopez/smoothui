import { SITE_PAGES } from "@docs/lib/site-links";
import {
  ComponentBrowser,
  ComponentSeparator,
} from "@docs/components/component-browser";
import { DocsFloatNav } from "@docs/components/docs-float-nav";
import DocsFooter from "@docs/components/docs-footer";
import { DocsHeader } from "@docs/components/docs-header";
import { DocsSidebarFluidHover } from "@docs/components/docs-sidebar-fluid-hover";
import { DocsSidebarItem } from "@docs/components/docs-sidebar-item";
import { NavSponsorCard } from "@docs/components/nav-sponsor-card";
import { componentChange } from "@docs/lib/catalogue-badges";
import { decorateNewPages } from "@docs/lib/decorate-new";
import { decorateSidebarCategories } from "@docs/lib/decorate-sidebar-categories";
import { getGalleryCharts, getGalleryComponents } from "@docs/lib/gallery";
import { injectPlannedPrimitives } from "@docs/lib/inject-planned-primitives";
import { baseOptions } from "@docs/lib/layout.shared";
import { source } from "@docs/lib/source";
import { DocsLayout } from "fumadocs-ui/layouts/notebook";

export default function Layout({ children }: LayoutProps<"/docs">) {
  const tree = decorateSidebarCategories(
    injectPlannedPrimitives(decorateNewPages(source.pageTree, source)),
  );
  const options = baseOptions();
  const toEntry = ({
    slug,
    title,
    category,
  }: {
    slug: string;
    title: string;
    category: string;
  }) => ({
    category,
    change: componentChange(slug),
    slug,
    title,
  });
  const entries = getGalleryComponents().map(toEntry);
  const chartEntries = getGalleryCharts().map(toEntry);

  return (
    <ComponentBrowser chartEntries={chartEntries} entries={entries}>
      {/* First tab stop: jumps past the header and the long sidebar. */}
      <a
        className="focus-ring sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:font-medium focus:text-foreground focus:text-sm focus:shadow-md"
        href="#nd-page"
      >
        Skip to content
      </a>
      <DocsLayout
        tree={tree}
        {...options}
        // Small screens have no site menu, so the drawer carries the rest.
        links={SITE_PAGES.map(({ href, icon: Icon, title }) => ({
          icon: <Icon aria-hidden="true" />,
          text: title,
          url: href,
        }))}
        containerProps={{
          className: "docs-type",
          style: { "--fd-layout-width": "100%" } as React.CSSProperties,
        }}
        nav={{ ...options.nav, mode: "top" }}
        sidebar={{
          className: "docs-sidebar",
          // Collapsible so component and block pages can start with it closed and
          // reach it as an overlay — the stage there is worth more than a permanent
          // 240px column. Prose pages keep it open; see SplitDocsChrome.
          collapsible: true,
          components: {
            Item: DocsSidebarItem,
            Separator: ComponentSeparator,
          },
          footer: <NavSponsorCard key="nav-sponsor-card" />,
        }}
        slots={{
          ...options.slots,
          // Custom header: site menu + right-side search/changelog in one row.
          header: DocsHeader,
        }}
        tabMode="navbar"
      >
        {children}
        <DocsSidebarFluidHover />
        {/* SEO footer inside the scroll flow, spanning the full grid width so it
          lands at the bottom without breaking the 100dvh layout. DocsFooter
          constrains its content to the main column band.

          The row is pinned to the last explicit grid line rather than left to
          auto-placement: as a full-width item with no row of its own, the
          browser dropped it into the first gap it fitted — above `main` — and on
          narrow screens the whole footer rendered before the page content. */}
        <div
          className="[grid-column:1/-1] [grid-row-start:-1]"
          key="docs-footer"
        >
          <DocsFloatNav />
          {/* Split pages replace the footer, not the floating controls. */}
          <div data-docs-seo-footer>
            <DocsFooter />
          </div>
        </div>
      </DocsLayout>
    </ComponentBrowser>
  );
}
