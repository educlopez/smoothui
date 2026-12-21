import { socialPrint } from "@docs/lib/social-print";
import { notFound } from "next/navigation";

const editions = {
  blog: "React Animation Tutorials & Guides",
  docs: "Documentation",
} as const;

export const dynamic = "force-static";
export function generateStaticParams() {
  return Object.keys(editions).map((section) => ({ section }));
}
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ section: string }> },
) {
  const { section } = await params;
  if (section !== "docs" && section !== "blog") {
    notFound();
  }
  return socialPrint(editions[section]);
}
