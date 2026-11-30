import { getBlockCategories } from "@docs/lib/blocks-gallery";
import { ShowcasePreviewCard } from "./showcase-preview-card";

const BLOCKS_SUFFIX = / Blocks$/;

/**
 * Server wrapper for the blocks index, used as an MDX component.
 *
 * Reading the categories on the server keeps the counts honest — they come from
 * the category pages themselves — and leaves the client with nothing to fetch.
 */
export const BlocksGalleryPage = async () => {
  const categories = await getBlockCategories();

  return (
    <div className="not-prose @container space-y-12" data-block-showcase="">
      <nav aria-label="Block categories" className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <a
            className="focus-ring state-transition inline-flex min-h-10 items-center rounded-full bg-secondary px-3 text-foreground text-sm outline-none hover:bg-muted"
            href={`#block-category-${category.slug}`}
            key={category.slug}
          >
            {category.title.replace(BLOCKS_SUFFIX, "")}
          </a>
        ))}
      </nav>
      {categories.map((category) => (
        <section
          aria-labelledby={`block-category-${category.slug}`}
          key={category.slug}
        >
          <h2
            className="mb-4 scroll-mt-24 font-allo-display font-semibold text-2xl text-foreground tracking-tight"
            id={`block-category-${category.slug}`}
          >
            {category.title}
          </h2>
          <ul className="m-0 grid list-none @min-[52rem]:grid-cols-2 grid-cols-1 gap-x-5 gap-y-7 p-0">
            {category.blocks.map((slug, index) => (
              <li className="min-w-0" key={slug}>
                <ShowcasePreviewCard
                  href={`${category.href}#${slug}`}
                  id={slug}
                  title={`${category.title.replace(BLOCKS_SUFFIX, "")} ${index + 1}`}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};
