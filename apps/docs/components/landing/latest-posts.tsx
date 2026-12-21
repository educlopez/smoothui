import { SectionHeader } from "@docs/components/landing/section-header";
import { PostCover } from "@docs/components/post-cover";
import { Button } from "@docs/components/smoothbutton";
import { blogSource, formatDate, getReadingTime } from "@docs/lib/blog-source";
import Link from "next/link";
import { IconChevronRightFill24 } from "nucleo-core-fill-24";

const COMPARISON_POST = "/blog/best-react-animation-libraries";
const COMPARISON_ANCHOR = "react animation library comparison";
const COMPARISON_CARD_HEADING = "React animation library comparison";

export async function LatestPosts() {
  const posts = blogSource
    .getPages()
    .sort(
      (a, b) =>
        new Date(b.data.date as string).getTime() -
        new Date(a.data.date as string).getTime(),
    )
    .slice(0, 4);

  if (posts.length === 0) {
    return null;
  }

  const withMeta = await Promise.all(
    posts.map(async (post) => ({
      post,
      readingTime: getReadingTime(await post.data.getText("processed")),
    })),
  );

  return (
    <section className="relative bg-background px-8 py-24 transition">
      <SectionHeader
        align="left"
        description={
          <>
            Tutorials and deep dives on animated React components for shadcn/ui.
            For engines, read the{" "}
            <Link
              className="focus-ring rounded-sm font-medium text-foreground underline underline-offset-4 outline-none"
              href="/blog/best-react-animation-libraries"
            >
              {COMPARISON_ANCHOR}
            </Link>
            .
          </>
        }
        title="From the blog"
      />

      <div className="mx-auto mt-9 grid w-full max-w-[var(--landing-content-limit,80rem)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {withMeta.map(({ post, readingTime }) => {
          // This post is the canonical URL for "animation library". The card
          // must not repeat its title or meta description, or the home starts
          // competing for that query. The anchor is the only wording.
          const isComparison = post.url === COMPARISON_POST;

          return (
            <article className="group relative" key={post.url}>
              <Link
                className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-colors hover:bg-muted/50"
                href={post.url}
                transitionTypes={["nav-forward"]}
              >
                <PostCover
                  alt={isComparison ? "" : post.data.title}
                  className="aspect-[2/1] border-border border-b"
                  image={post.data.image as string | undefined}
                  seed={post.url}
                />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
                    <time dateTime={post.data.date as string}>
                      {formatDate(post.data.date as string)}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span>{readingTime} min read</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-foreground tracking-tight transition-colors group-hover:text-foreground">
                    {isComparison ? COMPARISON_CARD_HEADING : post.data.title}
                  </h3>
                  {isComparison ? null : (
                    <p className="mt-2 line-clamp-2 text-muted-foreground text-sm leading-relaxed">
                      {post.data.description}
                    </p>
                  )}
                  <span className="mt-auto flex items-center gap-1 pt-4 font-medium text-foreground text-sm">
                    Read
                    <IconChevronRightFill24
                      aria-hidden="true"
                      className="size-3.5 translate-y-px transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            </article>
          );
        })}
      </div>

      <div className="mx-auto mt-8 flex justify-center">
        <Button asChild size="lg" variant="outline">
          <Link href="/blog">
            <span className="flex items-center gap-1">
              <span>View all posts</span>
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
