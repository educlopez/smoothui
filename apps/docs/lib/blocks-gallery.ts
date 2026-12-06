import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { source } from "@docs/lib/source";

export interface BlockCategoryMeta {
  blocks: string[];
  count: number;
  description: string;
  href: string;
  slug: string;
  title: string;
}

const PREVIEW_TAG = /<Preview\s+path="([^"]+)"/g;
const MDX_EXTENSION = /\.mdx$/;
const BLOCKS_DIR = join(process.cwd(), "content", "docs", "blocks");

/**
 * Every block category, with the count and the cover its card needs.
 *
 * Counts come from the MDX rather than a hand-kept number, so adding a
 * `<Preview>` to a category page updates the index by itself.
 */
export const getBlockCategories = async (): Promise<BlockCategoryMeta[]> => {
  const files = await readdir(BLOCKS_DIR);
  const mdxFiles = files.filter(
    (file) => file.endsWith(".mdx") && file !== "index.mdx"
  );

  const entries = await Promise.all(
    mdxFiles.map(async (file): Promise<BlockCategoryMeta | null> => {
      const slug = file.replace(MDX_EXTENSION, "");
      const page = source.getPage(["blocks", slug]);

      if (!page) {
        return null;
      }

      const body = await readFile(join(BLOCKS_DIR, file), "utf-8");
      const blocks = [...body.matchAll(PREVIEW_TAG)].flatMap((match) =>
        match[1] ? [match[1]] : []
      );

      if (blocks.length === 0) {
        return null;
      }

      return {
        blocks,
        count: blocks.length,
        description: page.data.description ?? "",
        href: page.url,
        slug,
        title: page.data.title,
      };
    })
  );

  return entries
    .filter((entry): entry is BlockCategoryMeta => entry !== null)
    .sort((a, b) => a.title.localeCompare(b.title));
};
