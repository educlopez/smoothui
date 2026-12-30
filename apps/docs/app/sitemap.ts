import { author } from "@docs/lib/author";
import { blogSource } from "@docs/lib/blog-source";
import { getLastModified } from "@docs/lib/last-modified";
import { source } from "@docs/lib/source";
import type { InferPageType } from "fumadocs-core/source";
import type { MetadataRoute } from "next";

type DocPage = InferPageType<typeof source>;

export const revalidate = false;

const baseUrl = "https://smoothui.dev";

// Popular components that should have higher priority
const popularComponents = new Set([
  "expandable-cards",
  "dynamic-island",
  "float-input",
  "scramble-hover",
  "accordion",
  "dialog",
  "infinite-slider",
  "number-flow",
  "typewriter-text",
  "button-copy",
]);

// Category landing pages (highest component priority)
const categoryPages = new Set([
  "buttons",
  "text-animations",
  "cards",
  "forms",
  "notifications",
]);

// High-value guide pages
const importantGuides = new Set([
  "installation",
  "shadcn-alternative",
  "animated-components",
  "animation-best-practices",
  "hooks",
  "utilities",
  "index",
]);

const getPriority = (url: string): number => {
  // Index pages for sections
  if (url === "/docs/components" || url === "/docs/blocks") {
    return 0.8;
  }

  // Guide pages
  if (url.startsWith("/docs/guides")) {
    const slug = url.split("/").pop() ?? "";
    return importantGuides.has(slug) ? 0.7 : 0.5;
  }

  // Component pages
  if (url.startsWith("/docs/components/")) {
    const slug = url.split("/").pop() ?? "";
    // Category pages get highest priority
    if (categoryPages.has(slug)) {
      return 0.8;
    }
    return popularComponents.has(slug) ? 0.7 : 0.6;
  }

  // Chart pages
  if (url.startsWith("/docs/charts")) {
    return url === "/docs/charts" ? 0.8 : 0.6;
  }

  // Primitive pages (owned headless layer)
  if (url.startsWith("/docs/primitives")) {
    return url === "/docs/primitives" ? 0.8 : 0.7;
  }

  // Block pages
  if (url.startsWith("/docs/blocks/")) {
    return 0.6;
  }

  return 0.5;
};

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string): string => new URL(path, baseUrl).toString();

  const docPages: { lastModified?: number; page: DocPage }[] = source
    .getPages()
    .map((page) => ({
      lastModified: getLastModified(page.data.info.path),
      page,
    }));

  return [
    {
      changeFrequency: "monthly",
      priority: 1,
      url: url("/"),
    },
    {
      changeFrequency: "monthly",
      priority: 0.8,
      url: url("/docs"),
    },
    ...docPages.flatMap(
      ({ page, lastModified }) =>
        ({
          changeFrequency: "weekly",
          lastModified: lastModified ? new Date(lastModified) : undefined,
          priority: getPriority(page.url),
          url: url(page.url),
        }) as MetadataRoute.Sitemap[number],
    ),
    {
      changeFrequency: "weekly",
      priority: 0.7,
      url: url("/blog"),
    },
    {
      changeFrequency: "monthly",
      priority: 0.6,
      url: url("/playground"),
    },
    { changeFrequency: "monthly", priority: 0.6, url: url("/sounds") },
    { changeFrequency: "monthly", priority: 0.6, url: url(author.path) },
    ...blogSource.getPages().map(
      (post) =>
        ({
          changeFrequency: "monthly",
          lastModified: post.data.date
            ? new Date(post.data.date as string)
            : undefined,
          priority: 0.6,
          url: url(post.url),
        }) as MetadataRoute.Sitemap[number],
    ),
  ];
}
