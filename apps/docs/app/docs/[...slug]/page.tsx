import { AddToKitButton } from "@docs/components/add-to-kit-button";
import { BlurMagic } from "@docs/components/blurmagic/blurmagic";
import { BodyText } from "@docs/components/body-text";
import { brandify } from "@docs/components/brand-mark";
import { brandMdxComponents } from "@docs/components/brand-mdx";
import { BreadcrumbSchema } from "@docs/components/breadcrumb-schema";
import { BundleSizeBadge } from "@docs/components/bundle-size-badge";
import { ChangelogEntry } from "@docs/components/changelog-entry";
import { ChangeBadge } from "@docs/components/component-browser";
import { ComponentSchema } from "@docs/components/component-schema";
import { Contributor } from "@docs/components/contributor";
import { DocsDiagram } from "@docs/components/docs-diagram";
import { DocsFooterContent } from "@docs/components/docs-footer";
import { ReadingMarker } from "@docs/components/docs-reading/reading-marker";
import { DocsStageFigure } from "@docs/components/docs-stage-figure";
import { DocsStagePanel } from "@docs/components/docs-stage-panel";
import { FeatureCard } from "@docs/components/feature-card";
import { FeatureCardHover } from "@docs/components/feature-card-hover";
import {
  BlocksGalleryPage,
  ChartsGalleryPage,
  GalleryPage,
  PrimitivesGalleryPage,
  TemplateShowcase,
  TemplatesGalleryPage,
} from "@docs/components/gallery";
import {
  OtpVerificationExample,
  UploadProgressExample,
} from "@docs/components/install-workflow-examples";
import { Installer } from "@docs/components/installer";
import { BgLines } from "@docs/components/landing/bg-lines";
import Divider from "@docs/components/landing/divider";
import { LastModified } from "@docs/components/last-modified";
import {
  McpClientPanel,
  McpClientTabs,
} from "@docs/components/mcp-client-tabs";
import { PackageManagerTabs } from "@docs/components/package-manager-tabs";
import { PageActions } from "@docs/components/page-actions";
import { PoweredBy } from "@docs/components/powered-by";
import { loadPreview, Preview } from "@docs/components/preview";
import { DocsBreadcrumb } from "@docs/components/preview/docs-breadcrumb";
import { SplitDocsChrome } from "@docs/components/preview/split-docs-chrome";
import { SplitPreviewShell } from "@docs/components/preview/split-shell";
import { Reference } from "@docs/components/reference";
import { SponsorsPageContent } from "@docs/components/sponsors-page-content";
import { sampleStaticParams } from "@docs/lib/ci-static-params";
import { domain } from "@docs/lib/domain";
import {
  type ContributorInfo,
  getComponentContributors,
} from "@docs/lib/git-contributor";
import { requiresUiSdkInstaller } from "@docs/lib/install-edition";
import { getLastModified } from "@docs/lib/last-modified";
import { createMetadata } from "@docs/lib/metadata";
import { getAllPackageNameMapping, getPackage } from "@docs/lib/package";
import { createUiSdkRegistry } from "@docs/lib/registry-ui-sdk";
import { getSectionNav } from "@docs/lib/section-nav";
import { getPageImage, source } from "@docs/lib/source";
import { typeGenerator } from "@docs/mdx-components";
import AIApprovalFlow from "@repo/smoothui/templates/ai-approval-flow";
import { findNeighbour } from "fumadocs-core/page-tree";
import type { TableOfContents } from "fumadocs-core/toc";
import { AutoTypeTable } from "fumadocs-typescript/ui";
import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/page";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconChevronDownFill24 } from "nucleo-core-fill-24";

export const revalidate = false;

// Same rewrites the old source accordion applied, so tabs show the paths a user
// will actually have after installing.
const SHADCN_SOURCE_IMPORT = /@repo\/shadcn-ui\//g;
const REPO_SOURCE_IMPORT = /@repo\//g;

// Keep the generated API reference in the reading flow without opening it by default.
const AutoTypeTableWithGenerator = (
  props: React.ComponentProps<typeof AutoTypeTable>
) => (
  <details className="group/props my-3 min-w-0" data-props-disclosure="">
    <summary className="not-prose focus-ring state-transition flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-border bg-card px-3 text-foreground text-sm outline-none hover:bg-muted [&::-webkit-details-marker]:hidden">
      <span className="shrink-0 font-medium">View props</span>
      {props.name ? (
        <span className="min-w-0 truncate font-mono text-muted-foreground text-xs">
          {props.name}
        </span>
      ) : null}
      <IconChevronDownFill24
        aria-hidden="true"
        className="ms-auto size-3 shrink-0 text-muted-foreground group-open/props:rotate-180 motion-safe:transition-transform"
      />
    </summary>
    <AutoTypeTable {...props} data-docs-props="" generator={typeGenerator} />
  </details>
);

// Renders BodyText as div to avoid <p>-in-<p> hydration errors when MDX wraps content in <p>
const BodyTextAsDiv = (props: React.ComponentProps<typeof BodyText>) => (
  <BodyText as="div" {...props} />
);

// The file tree for one demo, keyed by where each file lands after installing —
// the registry writes every package to `components/smoothui/<name>/`. The demo
// itself is not installed anywhere; it is the usage example, so it sits at the
// root of the tree.
const toPreviewFiles = (data: Awaited<ReturnType<typeof loadPreview>>) => [
  { code: data.parsedCode, path: "demo.tsx" },
  ...data.sourceComponents.map((component) => ({
    code: component.source
      .replace(SHADCN_SOURCE_IMPORT, "@/")
      .replace(REPO_SOURCE_IMPORT, "@/components/smoothui/"),
    path: component.target,
  })),
];

export default async function Page(props: PageProps<"/docs/[...slug]">) {
  const params = await props.params;
  const page = source.getPage(params.slug);

  if (!page) {
    notFound();
  }

  const loaded = await page.data.load();
  const { body: MDX, toc } = loaded;

  // Build-time git manifest. The fumadocs last-modified plugin spawned `git`
  // on every request; the serverless runtime has no git binary.
  const lastModified = getLastModified(page.data.info.path);

  const type = page.data.info.path.startsWith("blocks") ? "block" : "component";
  const isComponentOrBlock =
    page.slugs[0] === "libraries" ||
    page.slugs[0] === "transitions" ||
    page.data.info.path.startsWith("charts") ||
    page.data.info.path.startsWith("components") ||
    page.data.info.path.startsWith("blocks");

  // Get the component name from the last slug (skip index pages).
  //
  // Block pages are excluded on purpose: a page like `blocks/hero` documents
  // five packages and is not one itself, so `/r/hero.json` 500s and the bundle
  // size 404s. Everything that identifies a single package — Open in v0, the
  // bundle badge, the registry URL — belongs on each block's own toolbar.
  const componentName =
    isComponentOrBlock && type !== "block" && page.slugs.length > 1
      ? (page.slugs.at(-1) ?? null)
      : null;
  const registryUrl = componentName
    ? `${domain}/r/${componentName}.json`
    : null;

  const { dependencies } = page.data;
  const { references } = page.data;
  const contributorFromFrontmatter = page.data.contributor;

  // Get all contributors from GitHub API (automatic, similar to lastModified)
  // During build, we might hit rate limits, so we gracefully handle failures
  let allContributors: ContributorInfo[] = [];
  let creator: { name: string; url?: string; avatar?: string } | null = null;

  if (componentName) {
    try {
      allContributors = await getComponentContributors(type, componentName);
    } catch (error) {
      // Log error but don't fail the page generation
      // This allows the page to build successfully even if GitHub API is unavailable
      console.error(
        `Failed to fetch contributors for ${type}/${componentName}:`,
        error instanceof Error ? error.message : String(error)
      );
      allContributors = [];
    }

    // Get creator (first contributor or from frontmatter)
    if (contributorFromFrontmatter) {
      creator = {
        avatar: contributorFromFrontmatter.avatar,
        name: contributorFromFrontmatter.name,
        url: contributorFromFrontmatter.url,
      };
    } else if (allContributors.length > 0) {
      const [firstContributor] = allContributors;
      creator = {
        avatar: firstContributor.avatar,
        name: firstContributor.name,
        url: firstContributor.url,
      };
    }
  } else if (contributorFromFrontmatter) {
    creator = {
      avatar: contributorFromFrontmatter.avatar,
      name: contributorFromFrontmatter.name,
      url: contributorFromFrontmatter.url,
    };
  }

  // Split is the default for component pages: one component, one stage. A block
  // page documents several blocks at once, so it stays stacked — each preview
  // full width under the section that describes it, with its own controls.
  //
  // Templates opt out entirely: a whole surface does not fit in half a viewport,
  // and its source is not what someone is deciding on. They get stills and a
  // live preview instead.
  const { installer } = page.data;
  const isTemplate = page.data.info.path.startsWith("templates/");
  const isTemplateDetail = isTemplate && page.slugs.length > 1;
  const isSplit = Boolean(
    installer && !isTemplate && (page.data.splitPreview ?? type === "component")
  );

  const previewData =
    isSplit && installer ? await loadPreview({ path: installer, type }) : null;

  // What a template installs alongside itself, resolved the same way the registry
  // resolves it — so the list on the page cannot drift from what you actually get.
  const templateData =
    isTemplateDetail && installer
      ? await loadPreview({ path: installer, type: "block" })
      : null;
  const templateDependencies = templateData
    ? [
        ...new Set(
          templateData.sourceComponents
            .map((component) => component.name)
            .filter((name) => !name.includes("/") && name !== installer)
        ),
      ].sort()
    : [];

  // Blocks are full-width page sections. Capping the article at 1200px showed
  // every hero at a width nobody ships one at, which is the whole reason to be
  // looking at a preview.
  //
  // `min-w-0` is not cosmetic: the article is a grid item, so it defaults to
  // `min-width: auto` and sizes itself to its widest content. One long Tailwind
  // class string in a source file stretched it to ~3900px, which pushed the
  // preview column off screen instead of scrolling inside the code pane.
  // The index galleries are wall-to-wall previews, same as a block page, so
  // they get the whole track rather than the reading-width cap.
  const isBlocksIndex = type === "block" && page.slugs.length === 1;
  const isGalleryIndex =
    page.slugs[0] === "technologies" ||
    ((isComponentOrBlock || isTemplate) && page.slugs.length === 1);
  let contentWidth = "min-w-0";
  if (!isSplit) {
    contentWidth =
      type === "block" || isGalleryIndex
        ? "min-w-0 max-w-none"
        : "min-w-0 max-w-[75rem]";
    if (isTemplateDetail) {
      // A template page is a page of screenshots, so it reads at the width of
      // one screenshot, centred — not stretched across the whole track the way
      // a catalogue of previews wants to be.
      // The landing's measurements: `max-w-7xl`, centred, with a vertical rule
      // down each edge. A template page is a shop page, so it belongs to that
      // family rather than to the docs reading column.
      //
      // `!` on purpose: `full: true` pages are un-capped by an unlayered rule in
      // global.css, which beats a layered utility.
      // `bg-card` on the column is what makes the decoration read as a
      // gutter: the striped layer behind covers the whole track, and the column
      // masks it over its own width.
      contentWidth = "relative mx-auto min-w-0 max-w-7xl! bg-card";
    }
  }

  // The install section is injected by the layout, not written in the MDX, so it
  // is missing from the generated table of contents. Only add the entry where
  // the anchor actually exists — block pages install per block, from each
  // preview's own toolbar.
  const updatedToc: TableOfContents = installer
    ? [{ depth: 2, title: "Installation", url: "#installation" }, ...toc]
    : toc;

  const hasDependencies =
    Array.isArray(dependencies) && dependencies.length > 0;
  const hasReferences = Array.isArray(references) && references.length > 0;
  const hasContributor = creator !== null;

  const footerContent =
    hasDependencies || hasReferences || hasContributor ? (
      <>
        {hasContributor && creator ? (
          <Contributor contributors={allContributors} creator={creator} />
        ) : null}
        {hasDependencies ? <PoweredBy packages={dependencies} /> : null}
        {hasReferences ? <Reference sources={references} /> : null}
      </>
    ) : undefined;

  const pageTitle = (
    <DocsTitle className="docs-page-title font-allo-display font-semibold">
      {brandify(page.data.heading ?? page.data.title)}
    </DocsTitle>
  );
  const heading = (
    <header className="docs-intro">
      {componentName ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {pageTitle}
          <span className="inline-flex h-5 self-center empty:hidden">
            <ChangeBadge href={page.url} />
          </span>
        </div>
      ) : (
        pageTitle
      )}
      {page.data.description ? (
        <DocsDescription className="text-base leading-relaxed">
          {brandify(page.data.description)}
        </DocsDescription>
      ) : null}
    </header>
  );

  const mdxBody = (
    <MDX
      components={{
        ...defaultMdxComponents,
        ...brandMdxComponents,
        Accordion,
        Accordions,
        AIApprovalFlow,
        AutoTypeTable: AutoTypeTableWithGenerator,
        BlocksGallery: BlocksGalleryPage,
        BodyText: BodyTextAsDiv,
        ChangelogEntry,
        ChartsGallery: ChartsGalleryPage,
        Contributor,
        Diagram: DocsDiagram,
        Divider,
        DocsStageFigure,
        DocsStagePanel,
        FeatureCard,
        FeatureCardHover,
        GalleryPage,
        Installer,
        McpClientPanel,
        McpClientTabs,
        OtpVerificationExample,
        PackageManagerTabs,
        PoweredBy,
        Preview,
        PrimitivesGallery: PrimitivesGalleryPage,
        // HTML `ref` attribute conflicts with `forwardRef`
        pre: (preProps) => {
          const { ref: _ref, ...restProps } = preProps;
          return (
            <CodeBlock {...restProps}>
              <Pre>{restProps.children}</Pre>
            </CodeBlock>
          );
        },
        Reference,
        SponsorsPageContent,
        Tab,
        Tabs,
        TemplatesGallery: TemplatesGalleryPage,
        UploadProgressExample,
      }}
    />
  );

  const actionRow = (
    <div className="docs-page-tools not-prose flex flex-wrap items-center gap-2 py-2">
      <PageActions
        githubUrl={`https://github.com/educlopez/smoothui/blob/${process.env.NEXT_PUBLIC_GITHUB_BRANCH ?? "monorepo"}/apps/docs/content/docs/${page.slugs.join("/")}.mdx`}
        markdownUrl={`${page.url}.mdx`}
        registryUrl={registryUrl}
      />
      {installer ? (
        <AddToKitButton
          iconOnly
          size="sm"
          slug={installer}
          title={page.data.title}
        />
      ) : null}
      {componentName || lastModified ? (
        <div className="order-last flex w-full items-center gap-2 pt-2 sm:order-0 sm:ml-auto sm:w-auto sm:pt-0">
          {componentName ? <BundleSizeBadge slug={componentName} /> : null}
          {lastModified ? <LastModified lastModified={lastModified} /> : null}
        </div>
      ) : null}
    </div>
  );

  const neighbours = findNeighbour(source.pageTree, page.url);
  const sectionNav = getSectionNav(source.pageTree, page.url);

  const pageNav =
    neighbours.previous || neighbours.next ? (
      <nav
        aria-label="Adjacent documentation pages"
        className="not-prose mt-4 grid grid-cols-2 gap-2"
      >
        {neighbours.previous ? (
          <Link
            className="docs-panel focus-ring state-transition flex min-w-0 flex-col gap-0.5 px-3 py-2 outline-none hover:bg-muted"
            href={neighbours.previous.url}
          >
            <span className="text-muted-foreground text-xs">Previous</span>
            <span className="font-medium text-sm">
              {neighbours.previous.name}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {neighbours.next ? (
          <Link
            className="docs-panel focus-ring state-transition flex min-w-0 flex-col items-end gap-0.5 px-3 py-2 text-end outline-none hover:bg-muted"
            href={neighbours.next.url}
          >
            <span className="text-muted-foreground text-xs">Next</span>
            <span className="font-medium text-sm">{neighbours.next.name}</span>
          </Link>
        ) : null}
      </nav>
    ) : null;

  const sdkItem = installer
    ? await (await createUiSdkRegistry()).resolve(installer)
    : undefined;
  const defaultPackageName = installer
    ? (await getAllPackageNameMapping()).get(installer)
    : undefined;
  const defaultItem = defaultPackageName
    ? await getPackage(defaultPackageName)
    : undefined;
  const installSection = installer ? (
    <section aria-labelledby="installation" className="docs-install-section">
      <h2 id="installation">Installation</h2>
      <Installer
        addToKit={false}
        packageName={installer}
        uiSdk={
          requiresUiSdkInstaller(defaultItem?.dependencies)
            ? "required"
            : sdkItem !== undefined && sdkItem.status !== "unavailable"
        }
      />
    </section>
  ) : null;

  return (
    <>
      <BreadcrumbSchema slugs={page.slugs} title={page.data.title} />
      {/* The pages that earn the traffic had nothing describing what they are —
          only the site-wide graph and the breadcrumb. */}
      <ComponentSchema
        dependencies={dependencies}
        description={page.data.description ?? ""}
        installer={installer ?? undefined}
        slugs={page.slugs}
        title={page.data.title}
      />
      <DocsPage
        className={contentWidth}
        // Split pages render their own prev/next at the end of the reading
        // column; Fumadocs' full-width one underneath would be the same links
        // twice. The gallery indexes drop it too: a "next page" pointing at the
        // first category is noise under a grid that already links to all of
        // them.
        footer={isSplit || isGalleryIndex ? { enabled: false } : undefined}
        full={page.data.full ?? isSplit}
        tableOfContent={
          isSplit || isBlocksIndex
            ? { enabled: false }
            : {
                footer: footerContent,
                style: "clerk",
              }
        }
        // Headings below the blocks gallery must not mount an extra mobile
        // TOC row above the catalogue, even in full-width mode.
        tableOfContentPopover={isGalleryIndex ? { enabled: false } : undefined}
        toc={isSplit ? [] : updatedToc}
      >
        {isSplit && previewData ? (
          <DocsBody>
            <SplitDocsChrome />
            <SplitPreviewShell
              files={previewData ? toPreviewFiles(previewData) : []}
              footer={
                <>
                  {pageNav}
                  {/* The site footer belongs at the end of the reading column here,
                      not spanning the full width underneath the stage. The layout's
                      own copy is suppressed by SplitDocsChrome. Past the bottom
                      veil so the copyright bar stays sharp. */}
                  <div className="mt-5">
                    <DocsFooterContent />
                  </div>
                </>
              }
              nav={
                <DocsBreadcrumb
                  section={sectionNav.title}
                  title={page.data.title}
                />
              }
              popOutHref={
                installer
                  ? `${type === "block" ? "/blocks" : ""}/preview/${installer}`
                  : ""
              }
              title={page.data.title}
            >
              {heading}
              {actionRow}
              <ReadingMarker className="docs-editorial">
                <div>
                  {installSection}
                  {mdxBody}
                </div>
              </ReadingMarker>
              {/* On a split page there is no TOC column, and this content used to
                  live in its footer — contributors, dependencies and references
                  would have vanished. It ends the reading column instead. */}
              {footerContent ? (
                <div className="not-prose mt-6 flex flex-col gap-3 border-t pt-4">
                  {footerContent}
                </div>
              ) : null}
            </SplitPreviewShell>
          </DocsBody>
        ) : (
          <>
            {/* Blocks and the two index galleries borrow the split pages'
                chrome: the catalogue starts collapsed and the crumb doubles as
                its handle. These pages are wall-to-wall previews, so 240px of
                permanent sidebar was coming straight out of them. */}
            {isComponentOrBlock || isTemplate ? (
              <>
                <SplitDocsChrome hideLayoutFooter={false} />
                {/* Same geometry as the split pages: the row cancels the
                    article's 56px top padding so it starts pinned under the
                    navbar instead of travelling down on the first scroll, and
                    the content below it begins past the fade rather than opening
                    already smudged. */}
                {/* Desktop only. The crumb doubles as the handle for a sidebar
                    that is only collapsed on wide screens; on a phone the navbar
                    already carries the drawer toggle, and showing both would
                    offer the same sidebar twice. */}
                <div className="reading-gutters not-prose sticky top-14 z-10 mb-6 hidden items-center py-3 lg:-mt-14 lg:flex">
                  {/* The module only blurs; painting the page colour under the
                      mask is what makes the text dissolve instead of staying
                      legible-but-smudged. */}
                  <BlurMagic
                    background="var(--docs-page-surface)"
                    blur="6px"
                    className="reading-veil reading-veil-top"
                    side="top"
                    stop="72%"
                    style={{
                      background:
                        "linear-gradient(to bottom, var(--docs-page-surface) 72%, transparent)",
                    }}
                  />
                  <DocsBreadcrumb
                    section={sectionNav.title}
                    title={page.data.title}
                  />
                </div>
              </>
            ) : null}
            {/* A template page carries its own header — name, actions and the
                screens — so the docs title block and the copy/open row would be
                a second, weaker version of it. */}
            {!isTemplateDetail && heading}
            {!(isTemplateDetail || isGalleryIndex) && actionRow}
            <DocsBody
              className={
                isGalleryIndex || isTemplateDetail
                  ? undefined
                  : "docs-editorial"
              }
            >
              {/* The landing's gutters: the surface tone plus its diagonal
                  lines behind everything, and a rule down each edge of the
                  column. Fixed rather than absolute so the stripes do not stop
                  where the article stops. */}
              {isTemplateDetail ? (
                <>
                  <div className="pointer-events-none fixed inset-0 -z-20 bg-primary" />
                  <BgLines className="fixed inset-0 -z-10 max-w-none!" />
                </>
              ) : null}
              {isTemplateDetail && installer ? (
                <TemplateShowcase
                  description={page.data.description ?? ""}
                  installer={installer}
                  registryDependencies={templateDependencies}
                  title={page.data.title}
                  updatedAt={
                    lastModified
                      ? new Date(lastModified).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : undefined
                  }
                />
              ) : null}
              {installer && !isTemplateDetail && (
                <>
                  <Preview path={installer} type={type} />
                  {installSection}
                </>
              )}
              {mdxBody}
            </DocsBody>
          </>
        )}
      </DocsPage>
    </>
  );
}

export async function generateMetadata(
  props: PageProps<"/docs/[...slug]">
): Promise<Metadata> {
  const { slug = [] } = await props.params;
  const page = source.getPage(slug);

  // biome-ignore lint/style/useBlockStatements: we need to return the metadata for the not found page
  if (!page)
    return createMetadata({
      title: "Not Found",
    });

  // Per-page fallback so pages without a frontmatter description don't all share
  // one generic (thin/duplicate) meta description.
  const [section] = slug;
  const SECTION_KINDS: Record<string, string> = {
    blocks: "block",
    guides: "guide",
  };
  const kind = (section ? SECTION_KINDS[section] : undefined) ?? "component";
  const description =
    page.data.description ??
    `${page.data.title} — an animated React ${kind} for shadcn/ui, built with Motion and Tailwind CSS. Copy, paste, and ship.`;

  const image = {
    height: 630,
    url: getPageImage(page).url,
    width: 1200,
  };

  const pageUrl = `/docs/${page.slugs.join("/")}`;

  return createMetadata({
    alternates: {
      canonical: pageUrl,
    },
    description,
    openGraph: {
      images: [image],
      url: pageUrl,
    },
    title: page.data.seoTitle ?? page.data.heading ?? page.data.title,
    twitter: {
      images: [image],
    },
  });
}

export function generateStaticParams() {
  return sampleStaticParams(source.generateParams(), ({ slug }) => slug);
}
