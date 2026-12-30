const SITE = "https://smoothui.dev";

/** The one person behind SmoothUI, shown on the author page and in posts. */
export const author = {
  bio: "AI design engineer in Madrid. I design and build SmoothUI, and write here about animating React interfaces.",
  image: "/author/eduardo-calvo-lopez.webp",
  links: [
    { href: "https://educalvolopez.com", label: "Portfolio" },
    { href: "https://github.com/educlopez", label: "GitHub" },
    { href: "https://x.com/educalvolpz", label: "X" },
    { href: "https://www.linkedin.com/in/educlopez", label: "LinkedIn" },
  ],
  name: "Eduardo Calvo López",
  path: "/author/eduardo-calvo-lopez",
} as const;

/**
 * Same `@id` as the person on educalvolopez.com, so search engines read both
 * sites as one author.
 */
export const authorSchema = {
  "@id": "https://educalvolopez.com/#eduardo-calvo-lopez",
  "@type": "Person",
  image: `${SITE}${author.image}`,
  jobTitle: "AI Design Engineer",
  name: author.name,
  sameAs: [
    `${SITE}${author.path}`,
    ...author.links.slice(1).map(({ href }) => href),
  ],
  url: author.links[0].href,
} as const;

export const authorPageSchema = {
  "@context": "https://schema.org",
  "@id": `${SITE}${author.path}`,
  "@type": "ProfilePage",
  mainEntity: { ...authorSchema, alternateName: ["Edu Calvo", "educalvolpz"] },
  url: `${SITE}${author.path}`,
} as const;
