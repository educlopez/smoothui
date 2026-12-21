import { describe, expect, it } from "vitest";
import { canonicalDocHref, docsHrefForSlug } from "../docs-href";

describe("docsHrefForSlug", () => {
  it("points primitive slugs at /docs/primitives", () => {
    expect(docsHrefForSlug("tabs")).toBe("/docs/primitives/tabs");
    expect(docsHrefForSlug("checkbox")).toBe("/docs/primitives/checkbox");
    expect(docsHrefForSlug("animated-tabs")).toBe("/docs/primitives/tabs");
  });

  it("points pattern slugs at /docs/components", () => {
    expect(docsHrefForSlug("magnetic-button")).toBe(
      "/docs/components/magnetic-button",
    );
  });

  it("points chart slugs at /docs/charts and skips the moved redirect", () => {
    expect(docsHrefForSlug("heatmap-chart")).toBe("/docs/charts/heatmap-chart");
    expect(canonicalDocHref("/docs/components/phase-ledger#usage")).toBe(
      "/docs/charts/phase-ledger#usage",
    );
  });

  it("sends retired chart pages to the chart that replaced them", () => {
    expect(docsHrefForSlug("dither-chart")).toBeNull();
    expect(canonicalDocHref("/docs/components/dither-chart")).toBe(
      "/docs/charts/area-chart",
    );
    expect(canonicalDocHref("/docs/charts/contribution-graph#usage")).toBe(
      "/docs/charts/heatmap-chart#usage",
    );
  });

  it("returns null for shared internals with no docs page", () => {
    expect(docsHrefForSlug("ai-core")).toBeNull();
  });
});

describe("canonicalDocHref", () => {
  it("uses the current destination for an authored legacy path", () => {
    expect(canonicalDocHref("/docs/components/accordion")).toBe(
      "/docs/primitives/accordion",
    );
    expect(canonicalDocHref("/docs/components/animated-input?x=1#usage")).toBe(
      "/docs/components/float-input?x=1#usage",
    );
  });

  it("leaves canonical, external and in-page links unchanged", () => {
    for (const href of [
      "/docs/primitives/accordion#usage",
      "https://example.com/docs/components/accordion",
      "#usage",
      undefined,
    ]) {
      expect(canonicalDocHref(href)).toBe(href);
    }
  });
});
