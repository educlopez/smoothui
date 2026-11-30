import { getBlockCategories } from "@docs/lib/blocks-gallery";
import { MediaCatalogue } from "./media-catalogue";

const BLOCKS_SUFFIX = / Blocks$/;

/**
 * Server wrapper for the blocks index, used as an MDX component.
 *
 * Reading the categories on the server keeps the counts honest — they come from
 * the category pages themselves — and leaves the client with nothing to fetch.
 */
export const BlocksGalleryPage = async () => {
  const categories = await getBlockCategories();

  const entries = categories.flatMap((category) =>
    category.blocks.map((slug, index) => ({
      href: `${category.href}#${slug}`,
      slug: `block-${slug}`,
      title: `${category.title.replace(BLOCKS_SUFFIX, "")} ${index + 1}`,
    }))
  );
  return <MediaCatalogue entries={entries} />;
};
