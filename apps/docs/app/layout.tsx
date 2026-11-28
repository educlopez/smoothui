import { SoundProvider } from "@docs/components/sound-provider";
import { COMPONENT_COUNT } from "@docs/lib/generated/counts";
import { KitProvider } from "@docs/lib/kit-context";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import "./global.css";
import "./docs-detail.css";
import "./portfolio-floats.css";
import { allo } from "./fonts";
import { smoothUISchema } from "./utils/schema";

const enableVercelAnalytics =
  process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS !== "false";

// The component count is the most persuasive number we have, so it comes from
// the generated counts rather than a figure typed once and left to rot — this
// description said "50+" while the real number was 130.
const SOCIAL_DESCRIPTION = `Beautiful animated React components with smooth Motion animations. Drop-in shadcn/ui compatible, fully customizable. ${COMPONENT_COUNT} free components for modern UIs.`;

export const metadata: Metadata = {
  description:
    "Animated React components with smooth Motion animations. Drop-in shadcn/ui compatible, fully customizable with Tailwind CSS.",
  icons: {
    shortcut: "/favicon.ico",
  },
  keywords: [
    "react components",
    "tailwindcss ui",
    "motion animations",
    "framer motion",
    "shadcn/ui",
    "shadcn ui components",
    "react ui library",
    "customizable components",
    "animated ui components",
    "dark mode components",
    "shadcn alternative",
  ],
  metadataBase: new URL("https://smoothui.dev"),
  openGraph: {
    description: SOCIAL_DESCRIPTION,
    images: [
      {
        alt: "SmoothUI: real components fanning out between Smooth and UI",
        height: 630,
        type: "image/gif",
        url: "https://smoothui.dev/social/og-animated.gif",
        width: 1200,
      },
    ],
    locale: "en_US",
    siteName: "SmoothUI",
    title: "SmoothUI - Animated React Components for shadcn/ui",
    type: "website",
    url: "https://smoothui.dev",
    videos: [
      {
        height: 630,
        type: "video/mp4",
        url: "https://smoothui.dev/social/og-animated.mp4",
        width: 1200,
      },
    ],
  },
  robots: {
    follow: true,
    googleBot: {
      follow: true,
      index: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    index: true,
  },
  title: {
    default:
      "SmoothUI - Animated React Components for shadcn/ui | Motion & Tailwind",
    template: "%s | SmoothUI",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@educalvolpz",
    description: SOCIAL_DESCRIPTION,
    // X does not animate GIFs or play og:video, so it gets the static poster.
    images: [
      {
        alt: "SmoothUI: real components fanning out between Smooth and UI",
        height: 630,
        url: "https://smoothui.dev/social/og-animated-poster.png",
        width: 1200,
      },
    ],
    site: "@educalvolpz",
    title: "SmoothUI - Animated React Components for shadcn/ui",
  },
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html className={allo.variable} lang="en" suppressHydrationWarning>
      <head>
        <meta content="SmoothUI" name="apple-mobile-web-app-title" />
        <link
          href="/blog/rss.xml"
          rel="alternate"
          title="SmoothUI Blog"
          type="application/rss+xml"
        />
        {/* Advertise the LLM-facing catalogue. The files existed but nothing
            pointed at them, so an agent had to guess the convention. */}
        <link href="/llms.txt" rel="alternate" type="text/plain" />
        <link href="/llms-full.txt" rel="alternate" type="text/plain" />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Schema.org JSON-LD structured data
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(smoothUISchema).replace(/</g, "\\u003c"),
          }}
          id="smoothui-schema"
          type="application/ld+json"
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        {enableVercelAnalytics && <Analytics />}
        {enableVercelAnalytics && <SpeedInsights />}
        <RootProvider>
          <SoundProvider>
            <KitProvider>{children}</KitProvider>
          </SoundProvider>
        </RootProvider>
      </body>
    </html>
  );
}
