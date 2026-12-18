"use client";

import AISources, { type AISource } from "@repo/smoothui/components/ai-sources";
import { SourceMark } from "./shared/source-mark";

const SOURCES: AISource[] = [
  {
    favicon: <SourceMark domain="canva.com" />,
    id: "1",
    snippet: "Tokens shipped as a single package, versioned with the product.",
    title: "How Canva scaled its design system to 100+ engineers",
    url: "https://canva.com/engineering",
  },
  {
    favicon: <SourceMark domain="strava.com" />,
    id: "2",
    snippet: "One motion spec across iOS, Android and web.",
    title: "Rebuilding the Strava design language",
    url: "https://strava.com/engineering",
  },
  {
    favicon: <SourceMark domain="duolingo.com" />,
    id: "3",
    snippet: "Every animation budgeted against a 60fps frame.",
    title: "Duolingo on animation performance",
    url: "https://blog.duolingo.com",
  },
  {
    favicon: <SourceMark domain="ramp.com" />,
    id: "4",
    title: "Ramp on component API design",
    url: "https://ramp.com/blog",
  },
  {
    favicon: <SourceMark domain="linear.app" />,
    id: "5",
    title: "How Linear thinks about interface latency",
    url: "https://linear.app/blog",
  },
];

const Example = () => (
  <div className="mx-auto flex w-full max-w-lg flex-col gap-8 p-8">
    {/* Hover the stack to see it fan apart, then open it — each logo travels
        into its own row rather than one set disappearing and another appearing. */}
    <AISources sources={SOURCES} />
    <AISources
      defaultOpen
      label="Retrieved chunks"
      sources={SOURCES.slice(0, 2)}
    />
  </div>
);

export default Example;
