import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { testimonialPosterLandscapes } from "../apps/docs/lib/landing-backgrounds";
import { mediaCatalog } from "../apps/docs/lib/media-catalog";
import { landscapes } from "../packages/data/scenes";

describe("landing background selection", () => {
  it("uses the two mosaic landscapes and records their block usage", () => {
    expect(testimonialPosterLandscapes.first.id).toBe("alpine-dawn");
    expect(testimonialPosterLandscapes.second.id).toBe("tidal-cove");
    expect(mediaCatalog).toHaveLength(107);
    const backgrounds = Object.values(testimonialPosterLandscapes);
    expect(backgrounds).toHaveLength(2);
    expect(new Set(backgrounds.map((asset) => asset.id)).size).toBe(2);
    for (const asset of backgrounds) {
      expect(landscapes).toContainEqual(asset);
      expect(asset.kind).toBe("photo");
      expect(
        mediaCatalog.find((entry) => entry.id === asset.id)?.usage,
      ).toContain("testimonials-4");
    }
  });

  it("removes the five retired decorative photo references", () => {
    const sources = [
      "features",
      "ai-section",
      "skills-section",
      "what-they-say",
    ]
      .map((name) =>
        readFileSync(
          new URL(
            `../apps/docs/components/landing/${name}.tsx`,
            import.meta.url,
          ),
          "utf8",
        ),
      )
      .join("\n");
    for (const name of [
      "why-choose.webp",
      "ai-mcp.webp",
      "skill-meadow.webp",
      "testimonial-1.jpg",
      "testimonial-2.jpg",
    ]) {
      expect(sources).not.toContain(`/scenes/${name}`);
    }
  });
});
