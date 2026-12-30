import { authorSchema } from "@docs/lib/author";
import { blogCoverImage } from "@docs/lib/blog-cover";

const BASE_URL = "https://smoothui.dev";

interface ArticleSchemaProps {
  date: string;
  dateModified?: string;
  description: string;
  title: string;
  url: string;
}

export function ArticleSchema({
  title,
  description,
  date,
  dateModified,
  url,
}: ArticleSchemaProps) {
  const pageUrl = `${BASE_URL}${url}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    author: authorSchema,
    dateModified: dateModified ?? date,
    datePublished: date,
    description,
    headline: title,
    image: blogCoverImage(url),
    mainEntityOfPage: {
      "@id": pageUrl,
      "@type": "WebPage",
    },
    publisher: {
      "@id": `${BASE_URL}/#organization`,
      "@type": "Organization",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/logo-smoothui.svg`,
      },
      name: "SmoothUI",
      url: BASE_URL,
    },
    url: pageUrl,
  };

  // A plain <script>, not next/script: next/script injects JSON-LD on the
  // client, so it never reaches the server-rendered HTML crawlers read.
  return (
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Schema.org JSON-LD structured data requires innerHTML
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      type="application/ld+json"
    />
  );
}
