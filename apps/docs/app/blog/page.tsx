import { AuthorBadge, PostCard, ReadLink } from "@docs/components/post-card";
import { PostCover } from "@docs/components/post-cover";
import { blogSource, formatDate, getReadingTime } from "@docs/lib/blog-source";
import { createMetadata } from "@docs/lib/metadata";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = createMetadata({
  alternates: {
    canonical: "/blog",
  },
  description:
    "Tutorials, tips, and case studies on building beautiful animated React components with SmoothUI and Tailwind CSS.",
  openGraph: {
    images: ["/og/edition/blog"],
    url: "/blog",
  },
  title: "React Animation Tutorials & Guides",
  twitter: { images: ["/og/edition/blog"] },
});

export default async function BlogPage() {
  const posts = blogSource.getPages().sort((a, b) => {
    const dateA = new Date(a.data.date as string);
    const dateB = new Date(b.data.date as string);
    return dateB.getTime() - dateA.getTime();
  });

  const [featured, ...rest] = posts;

  if (!featured) {
    return null;
  }

  const featuredContent = await featured.data.getText("processed");
  const featuredReadingTime = getReadingTime(featuredContent);

  return (
    <main className="bg-background px-8">
      <div className="mx-auto max-w-7xl pt-12 pb-24 lg:pt-16">
        {/* Header */}
        <div className="mb-12 max-w-xl">
          <h1 className="text-balance font-semibold text-4xl text-foreground sm:text-5xl lg:tracking-tight">
            React Animation Tutorials &amp; Guides
          </h1>
          <p className="mt-3 text-muted-foreground">
            Tutorials, deep dives, and case studies on building beautiful
            animated React components.
          </p>
        </div>

        {/* All posts in one container — dark bg peeks through card corners */}
        <div className="overflow-hidden rounded-2xl border border-border">
          {/* Featured post */}
          <article className="group relative grid divide-x divide-border md:grid-cols-2">
            <Link
              className="focus-ring block bg-card p-6 outline-none focus-visible:ring-inset lg:p-10"
              href={featured.url}
              transitionTypes={["nav-forward"]}
            >
              <PostCover
                alt={featured.data.title}
                className="aspect-video rounded-[10px] border border-transparent shadow-black/10 shadow-md ring-1 ring-border"
                image={featured.data.image as string | undefined}
                seed={featured.url}
                sizes="(max-width: 768px) 100vw, 460px"
              />
            </Link>
            <div>
              <Link
                className="focus-ring flex h-full flex-col gap-4 bg-card p-6 outline-none focus-visible:ring-inset lg:p-10"
                href={featured.url}
                transitionTypes={["nav-forward"]}
              >
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <time dateTime={featured.data.date as string}>
                    {formatDate(featured.data.date as string)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{featuredReadingTime} min read</span>
                </div>
                <h2 className="state-transition text-balance font-semibold text-foreground text-lg group-hover:underline group-hover:decoration-border group-hover:underline-offset-4 md:text-xl">
                  {featured.data.title}
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {featured.data.description}
                </p>
                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                  {featured.data.author ? (
                    <AuthorBadge name={featured.data.author as string} />
                  ) : null}
                  <ReadLink />
                </div>
              </Link>
            </div>
          </article>

          {/* Posts grid */}
          {rest.length > 0 && (
            <div className="grid divide-x divide-y divide-border border-border border-t sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <PostCard key={post.url} post={post} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
