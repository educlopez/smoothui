import { PostCover } from "@docs/components/post-cover";
import { type blogSource, formatDate } from "@docs/lib/blog-source";
import type { InferPageType } from "fumadocs-core/source";
import Link from "next/link";
import { IconChevronRightFill24 } from "nucleo-core-fill-24";

const AUTHOR_AVATAR = "/examples/portraits/edu-calvo.webp";

export function AuthorBadge({ name }: { name: string }) {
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

export function ReadLink() {
  return (
    <span
      aria-hidden="true"
      className="state-transition flex items-center gap-1 font-medium text-muted-foreground text-sm group-hover:text-foreground"
    >
      Read
      <IconChevronRightFill24
        aria-hidden="true"
        className="size-3.5 translate-y-px transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </span>
  );
}

export function PostCard({
  post,
  showAuthor = true,
}: {
  post: InferPageType<typeof blogSource>;
  showAuthor?: boolean;
}) {
  return (
    <article className="group relative">
      <Link
        className="focus-ring state-transition flex h-full flex-col bg-card p-6 outline-none hover:bg-card/80 focus-visible:ring-inset lg:p-10"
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
          <h2 className="state-transition font-semibold text-foreground group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
            {post.data.title}
          </h2>
          <p className="text-muted-foreground text-sm">
            {post.data.description}
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-6">
          {showAuthor && post.data.author ? (
            <AuthorBadge name={post.data.author as string} />
          ) : null}
          <ReadLink />
        </div>
      </Link>
    </article>
  );
}
