import { blogSource } from "@docs/lib/blog-source";
import { socialPrint } from "@docs/lib/social-print";
import { notFound } from "next/navigation";

export const revalidate = false;

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { slug } = await params;
  const post = blogSource.getPage([slug]);

  if (!post) {
    notFound();
  }

  return socialPrint(post.data.title);
}

export function generateStaticParams() {
  return blogSource.getPages().map((page) => ({
    slug: page.slugs[0],
  }));
}
