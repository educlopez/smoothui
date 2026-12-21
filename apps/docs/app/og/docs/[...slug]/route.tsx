import { sampleStaticParams } from "@docs/lib/ci-static-params";
import { socialPrint } from "@docs/lib/social-print";
import { getPageImage, source } from "@docs/lib/source";
import type { InferPageType } from "fumadocs-core/source";
import { notFound } from "next/navigation";

export const revalidate = false;

interface RouteParams {
  params: Promise<{ slug: string[] }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));

  if (!page) {
    notFound();
  }

  return socialPrint(page.data.title);
}

export function generateStaticParams(): { slug: string[] }[] {
  return sampleStaticParams(
    source.getPages().map((page: InferPageType<typeof source>) => ({
      slug: getPageImage(page).segments,
    })),
    ({ slug }) => slug,
  );
}
