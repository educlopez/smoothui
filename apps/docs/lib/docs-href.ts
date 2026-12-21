import chartsMeta from "@docs/content/docs/charts/meta.json";
import componentsMeta from "@docs/content/docs/components/meta.json";
import primitivesMeta from "@docs/content/docs/primitives/meta.json";
import {
  docsComponentRedirects,
  resolveRegistryName,
} from "@docs/lib/legacy-registry";

const isDocSlug = (entry: string): boolean =>
  entry !== "index" && !entry.startsWith("---");

const PRIMITIVE_SLUGS = new Set(primitivesMeta.pages.filter(isDocSlug));
const COMPONENT_SLUGS = new Set(componentsMeta.pages.filter(isDocSlug));
const CHART_SLUGS = new Set(chartsMeta.pages.filter(isDocSlug));
const DOC_REDIRECTS = new Map(
  docsComponentRedirects().map(({ source, destination }) => [
    source,
    destination,
  ]),
);
const LINK_SUFFIX = /[?#]/;

/**
 * Docs URL for a registry / showcase slug, or `null` when there is no page
 * (shared internals such as `ai-core`).
 */
export const docsHrefForSlug = (slug: string): string | null => {
  const canonical = resolveRegistryName(slug);
  if (PRIMITIVE_SLUGS.has(canonical)) {
    return `/docs/primitives/${canonical}`;
  }
  if (COMPONENT_SLUGS.has(canonical)) {
    return `/docs/components/${canonical}`;
  }
  if (CHART_SLUGS.has(canonical)) {
    return `/docs/charts/${canonical}`;
  }
  return null;
};

/** Skip permanent redirects in authored links without changing their query or anchor. */
export const canonicalDocHref = (href?: string): string | undefined => {
  if (!href?.startsWith("/docs/")) {
    return href;
  }
  const suffixAt = href.search(LINK_SUFFIX);
  const path = suffixAt === -1 ? href : href.slice(0, suffixAt);
  const destination = DOC_REDIRECTS.get(path);
  return destination && suffixAt !== -1
    ? destination + href.slice(suffixAt)
    : (destination ?? href);
};
