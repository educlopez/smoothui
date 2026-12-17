import type { Metadata } from "next/types";

const alt = "SmoothUI wordmark surrounded by components and coffee mascots";

export const homeSocialPoster = {
  alt,
  height: 630,
  type: "image/png",
  url: "/social/cosmos-home.png",
  width: 1200,
};

export const homeSocialImage = {
  alt,
  height: 378,
  type: "image/gif",
  url: "/social/cosmos-home.gif",
  width: 720,
};

export const homeSocialVideo = {
  height: 630,
  type: "video/mp4",
  url: "/social/cosmos-home.mp4",
  width: 1200,
};

export function createMetadata(override: Metadata): Metadata {
  const inheritsDefaultImage =
    override.openGraph?.images === undefined ||
    override.openGraph?.images === null;

  return {
    ...override,
    alternates: {
      ...override.alternates,
    },
    openGraph: {
      description: override.description ?? undefined,
      locale: "en_US",
      siteName: "SmoothUI",
      title: override.title ?? undefined,
      type: "website",
      url: "https://smoothui.dev",
      ...override.openGraph,
      // An explicit `images: undefined` must not wipe the fallback.
      ...(inheritsDefaultImage ? { images: [homeSocialPoster] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      creator: "@educalvolpz",
      description: override.description ?? undefined,
      images: [homeSocialPoster],
      site: "@educalvolpz",
      title: override.title ?? undefined,
      ...override.twitter,
    },
  };
}

export const baseUrl =
  process.env.NODE_ENV === "development" ||
  !process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? new URL("http://localhost:3000")
    : new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
