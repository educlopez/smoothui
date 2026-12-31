import withBundleAnalyzer from "@next/bundle-analyzer";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import { usesSeparateCiTypecheck } from "./lib/ci-static-params";
import {
  docBasicDirectRedirects,
  docsComponentRedirects,
} from "./lib/legacy-registry";

const withMDX = createMDX();

const config: NextConfig = {
  experimental: {
    // Vercel restores this cache between builds, and it served stylesheets
    // from an older commit (PR 410 preview, Next 16.4.6).
    turbopackFileSystemCacheForBuild: false,
  },
  headers() {
    return [
      {
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET" },
        ],
        source: "/r/(.*)",
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],

    remotePatterns: [
      {
        hostname: "img.logo.dev",
        protocol: "https",
      },
      {
        hostname: "avatars.githubusercontent.com",
        protocol: "https",
      },
      {
        hostname: "pbs.twimg.com",
        protocol: "https",
      },
      {
        hostname: "abs.twimg.com",
        protocol: "https",
      },
      {
        hostname: "unavatar.io",
        protocol: "https",
      },
    ],
  },
  reactStrictMode: true,
  redirects() {
    return [
      // Component renames share their destination with the installer aliases.
      ...docsComponentRedirects(),
      {
        destination: "/docs/components",
        permanent: true,
        source: "/docs/libraries",
      },
      {
        destination: "https://github.com/educlopez/smoothui/discussions",
        permanent: true,
        source: "/docs/community",
      },
      {
        destination:
          "https://github.com/educlopez/smoothui/discussions/categories/ideas",
        permanent: true,
        source: "/docs/community/request",
      },
      {
        destination:
          "https://github.com/educlopez/smoothui/discussions/categories/show-and-tell",
        permanent: true,
        source: "/docs/community/showcase",
      },
      {
        destination: "/docs/blocks/logo-clouds",
        permanent: true,
        source: "/doc/blocks/logo-cloud",
      },
      {
        destination: "/docs/blocks/team-sections",
        permanent: true,
        source: "/doc/blocks/team",
      },
      // Direct /doc/basic/{old} → final URL, before the :component wildcard.
      ...docBasicDirectRedirects(),
      // Redirect /doc to /docs
      {
        destination: "/docs",
        permanent: true,
        source: "/doc",
      },
      {
        destination: "/docs/components/:component",
        permanent: true,
        source: "/doc/basic/:component",
      },
      {
        destination: "/docs/components/:component",
        permanent: true,
        source: "/doc/text/:component",
      },
      {
        destination: "/docs/components/:component",
        permanent: true,
        source: "/doc/ai/:component",
      },
      {
        destination: "/docs/components/:component",
        permanent: true,
        source: "/doc/components/:component",
      },
      // Redirect /doc/blocks/:block to /docs/blocks/:block
      {
        destination: "/docs/blocks/:block",
        permanent: true,
        source: "/doc/blocks/:block",
      },
      // Redirección genérica para cualquier otra ruta /doc/* -> /docs/*
      {
        destination: "/docs/:path*",
        permanent: true,
        source: "/doc/:path*",
      },
      // Redirect Guides
      {
        destination: "/docs/guides/installation",
        permanent: true,
        source: "/doc/installation",
      },
      {
        destination: "/docs/guides/design-principles",
        permanent: true,
        source: "/doc/design-principles",
      },
      {
        destination: "/docs/guides/mcp",
        permanent: true,
        source: "/doc/mcp",
      },
      {
        destination: "/docs/guides/changelog",
        permanent: true,
        source: "/doc/changelog",
      },
      {
        destination: "/docs/components/",
        permanent: true,
        source: "/doc/text",
      },
      {
        destination: "/docs/components/",
        permanent: true,
        source: "/doc/basic",
      },
      {
        destination: "/docs/components/",
        permanent: true,
        source: "/doc/ai",
      },
    ];
  },
  rewrites() {
    return [
      {
        destination: "/llms.mdx/:path*",
        source: "/docs/:path*.mdx",
      },
    ];
  },
  serverExternalPackages: [
    "ts-morph",
    "typescript",
    "oxc-transform",
    "twoslash",
    "shiki",
    "@takumi-rs/core",
  ],
  typescript: { ignoreBuildErrors: usesSeparateCiTypecheck() },
};

let nextConfig = withMDX({ ...config });

if (process.env.ANALYZE === "true") {
  nextConfig = withBundleAnalyzer()(nextConfig);
}

export default nextConfig;
