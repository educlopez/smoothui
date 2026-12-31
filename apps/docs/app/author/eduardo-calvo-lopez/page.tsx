import { PostCard } from "@docs/components/post-card";
import { author, authorPageSchema } from "@docs/lib/author";
import { blogSource } from "@docs/lib/blog-source";
import { createMetadata } from "@docs/lib/metadata";
import type { Metadata } from "next";
import Image from "next/image";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";

export const metadata: Metadata = createMetadata({
  alternates: { canonical: author.path },
  description: author.bio,
  openGraph: { type: "profile", url: author.path },
  title: author.name,
});

export default function AuthorPage() {
  const posts = blogSource
    .getPages()
    .sort(
      (a, b) =>
        new Date(b.data.date as string).getTime() -
        new Date(a.data.date as string).getTime(),
    );

  return (
    <main className="bg-background px-8">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Schema.org JSON-LD
        dangerouslySetInnerHTML={{ __html: JSON.stringify(authorPageSchema) }}
        type="application/ld+json"
      />
      <div className="mx-auto max-w-7xl pt-12 pb-24 lg:pt-16">
        <header className="mb-16 flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-10">
          <Image
            alt={author.name}
            className="size-32 shrink-0 rounded-2xl object-cover sm:size-44"
            height={176}
            priority
            src={author.image}
            width={176}
          />
          <div className="max-w-xl">
            <h1 className="text-balance font-semibold text-4xl text-foreground sm:text-5xl lg:tracking-tight">
              {author.name}
            </h1>
            <p className="mt-3 text-pretty text-muted-foreground">
              {author.bio}
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5">
              {author.links.map((link) => (
                <li key={link.href}>
                  <a
                    className="focus-ring state-transition inline-flex min-h-10 items-center gap-1 rounded-sm font-medium text-foreground text-sm outline-none hover:underline hover:decoration-border hover:underline-offset-4"
                    href={link.href}
                    rel="me noopener"
                    target="_blank"
                  >
                    {link.label}
                    <IconArrowUpRightFill24
                      aria-hidden="true"
                      className="size-3 opacity-60"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <h2 className="mb-6 font-semibold text-2xl text-foreground">Posts</h2>
        <div className="grid divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.url} post={post} showAuthor={false} />
          ))}
        </div>
      </div>
    </main>
  );
}
