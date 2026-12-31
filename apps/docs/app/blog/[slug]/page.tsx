import { ArticleSchema } from "@docs/components/article-schema";
import { blogHeadings } from "@docs/components/brand-mdx";
import { PostCover } from "@docs/components/post-cover";
import { RelatedPosts } from "@docs/components/related-posts";
import { ShareButtons } from "@docs/components/share-buttons";
import { author } from "@docs/lib/author";
import { blogSource, formatDate, getReadingTime } from "@docs/lib/blog-source";
import { sampleStaticParams } from "@docs/lib/ci-static-params";
import { createMetadata } from "@docs/lib/metadata";
import { getBlogPageImage } from "@docs/lib/source";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { DocsBody } from "fumadocs-ui/page";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = blogSource.getPage([slug]);

  if (!post) {
    notFound();
  }

  const MDX = post.data.body;
  const content = await post.data.getText("processed");
  const readingTime = getReadingTime(content);

  return (
    <>
      <ArticleSchema
        date={post.data.date as string}
        description={post.data.description ?? ""}
        title={post.data.title}
        url={post.url}
      />
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Schema.org JSON-LD
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                item: "https://smoothui.dev",
                name: "Home",
                position: 1,
              },
              {
                "@type": "ListItem",
                item: "https://smoothui.dev/blog",
                name: "Blog",
                position: 2,
              },
              {
                "@type": "ListItem",
                item: `https://smoothui.dev${post.url}`,
                name: post.data.title,
                position: 3,
              },
            ],
          }),
        }}
        type="application/ld+json"
      />
      <main className="mx-auto w-full max-w-7xl px-8 py-12">
        <Link
          className="focus-ring state-transition mb-8 inline-flex items-center gap-2 rounded-sm text-muted-foreground text-sm outline-none hover:text-foreground"
          href="/blog"
          transitionTypes={["nav-back"]}
        >
          ← Back to Blog
        </Link>

        <PostCover
          alt={post.data.title}
          className="mb-8 aspect-[16/10] rounded-2xl border border-border sm:aspect-[2/1]"
          image={post.data.image as string | undefined}
          seed={post.url}
          sizes="(max-width: 1024px) 100vw, 1280px"
        />

        <article>
          <header className="mb-8 border-b pb-8">
            <h1 className="mb-4 font-bold text-4xl">{post.data.title}</h1>
            <p className="mb-4 text-foreground/70 text-lg">
              {post.data.description}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-sm">
              {post.data.author ? (
                <div className="flex items-center gap-2">
                  <img
                    alt={post.data.author as string}
                    className="size-8 rounded-full object-cover"
                    draggable={false}
                    height={32}
                    loading="lazy"
                    src="/examples/portraits/edu-calvo.webp"
                    width={32}
                  />
                  <Link
                    className="focus-ring state-transition rounded-sm font-medium text-foreground outline-none hover:underline hover:decoration-border hover:underline-offset-4"
                    href={author.path}
                    rel="author"
                  >
                    {post.data.author as string}
                  </Link>
                </div>
              ) : null}
              <span>·</span>
              <time dateTime={post.data.date as string}>
                {formatDate(post.data.date as string)}
              </time>
              <span>·</span>
              <span>{readingTime} min read</span>
            </div>
          </header>

          <DocsBody>
            <MDX
              components={{
                ...defaultMdxComponents,
                ...blogHeadings,
                pre: (preProps) => {
                  const {
                    ref: _ref,
                    "aria-label": label,
                    ...restProps
                  } = preProps;
                  return (
                    <CodeBlock
                      {...restProps}
                      viewportProps={{ "aria-label": restProps.title || label }}
                    >
                      <Pre>{restProps.children}</Pre>
                    </CodeBlock>
                  );
                },
              }}
            />
          </DocsBody>

          <footer className="mt-12 border-t pt-8">
            <ShareButtons title={post.data.title} url={post.url} />
          </footer>

          <RelatedPosts currentSlug={slug} />
        </article>
      </main>
    </>
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = blogSource.getPage([slug]);

  if (!post) {
    return createMetadata({
      title: "Not Found",
    });
  }

  const image = getBlogPageImage(slug).url;

  return createMetadata({
    alternates: {
      canonical: `/blog/${slug}`,
    },
    description: post.data.description,
    openGraph: {
      authors: post.data.author ? [post.data.author as string] : undefined,
      images: [{ height: 630, url: image, width: 1200 }],
      publishedTime: post.data.date as string,
      type: "article",
      url: `/blog/${slug}`,
    },
    title: post.data.seoTitle ?? post.data.title,
    twitter: {
      images: [{ height: 630, url: image, width: 1200 }],
    },
  });
}

export function generateStaticParams() {
  return sampleStaticParams(
    blogSource.getPages().map((page) => ({ slug: page.slugs[0] })),
    ({ slug }) => slug,
  );
}
