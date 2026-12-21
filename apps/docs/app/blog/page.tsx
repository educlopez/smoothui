import { PostCover } from "@docs/components/post-cover";
import { blogSource, formatDate, getReadingTime } from "@docs/lib/blog-source";
import { createMetadata } from "@docs/lib/metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { IconChevronRightFill24 } from "nucleo-core-fill-24";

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

const AUTHOR_AVATAR =
  "https://ik.imagekit.io/16u211libb/avatar-educalvolpz.jpeg?updatedAt=1765524159631&tr=w-48,h-48,q-85,f-auto";

function AuthorBadge({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="size-6 overflow-hidden rounded-md border border-transparent bg-card shadow-black/15 shadow-md ring-1 ring-border">
        <img
          alt={name}
          className="size-full object-cover"
          height={24}
          src={AUTHOR_AVATAR}
          width={24}
        />
      </div>
      <span className="line-clamp-1 text-muted-foreground text-sm">{name}</span>
    </div>
  );
}

function ReadLink({ title }: { title: string }) {
  return (
    <span
      aria-label={`Read ${title}`}
      className="flex items-center gap-1 font-medium text-brand text-sm transition-colors duration-200 group-hover:text-foreground"
    >
      Read
      <IconChevronRightFill24
        aria-hidden="true"
        className="size-3.5 translate-y-px transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </span>
  );
}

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
              className="block bg-card p-6 lg:p-10"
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
                className="flex h-full flex-col gap-4 bg-card p-6 lg:p-10"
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
                <h2 className="text-balance font-semibold text-foreground text-lg transition-colors group-hover:text-brand md:text-xl">
                  {featured.data.title}
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {featured.data.description}
                </p>
                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                  {featured.data.author ? (
                    <AuthorBadge name={featured.data.author as string} />
                  ) : null}
                  <ReadLink title={featured.data.title} />
                </div>
              </Link>
            </div>
          </article>

          {/* Posts grid */}
          {rest.length > 0 && (
            <div className="grid divide-x divide-y divide-border border-border border-t sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <article className="group relative" key={post.url}>
                  <Link
                    className="flex h-full flex-col bg-card p-6 transition-colors duration-200 hover:bg-card/80 lg:p-10"
                    href={post.url}
                    transitionTypes={["nav-forward"]}
                  >
                    <PostCover
                      alt={post.data.title}
                      image={post.data.image}
                      seed={post.url}
                      className="mb-6 aspect-[16/10] rounded-xl"
                    />
                    <div className="flex flex-1 flex-col gap-3">
                      <time
                        className="text-muted-foreground text-sm"
                        dateTime={post.data.date as string}
                      >
                        {formatDate(post.data.date as string)}
                      </time>
                      <h2 className="font-semibold text-foreground transition-colors group-hover:text-brand">
                        {post.data.title}
                      </h2>
                      <p className="text-muted-foreground text-sm">
                        {post.data.description}
                      </p>
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-6">
                      {post.data.author ? (
                        <AuthorBadge name={post.data.author as string} />
                      ) : null}
                      <ReadLink title={post.data.title} />
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
