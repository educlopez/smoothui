import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mediaCatalog } from "../apps/docs/lib/media-catalog";
import { founder, getAvatarUrl } from "../packages/data";
import { appIcons } from "../packages/data/app-icons";
import { castAnimals, castPeople } from "../packages/data/cast";
import { productImages } from "../packages/data/products";
import { landscapes, sceneById } from "../packages/data/scenes";

describe("curated media catalog", () => {
  it("serves the cast, avatar crops and application icons from the docs", () => {
    const sources = [
      founder.avatar,
      ...[...castPeople, ...castAnimals, ...appIcons].map(({ src }) => src),
      ...castPeople.map(({ src }) => getAvatarUrl(src)),
    ];
    expect(new Set(sources).size).toBe(sources.length);
    for (const src of sources) {
      expect(src.startsWith("/examples/")).toBe(true);
      const bytes = readFileSync(`apps/docs/public${src}`);
      if (src.endsWith(".png")) {
        expect(bytes.subarray(1, 4).toString()).toBe("PNG");
      } else {
        expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
      }
    }
    const portrait = castPeople[0].src;
    expect(getAvatarUrl(portrait, 400)).toBe(portrait);
    const custom = "https://example.com/examples/people/me.webp?size=80";
    expect(getAvatarUrl(custom)).toBe(custom);
  });

  it("only exposes unique canonical images, never compatibility aliases", () => {
    expect(new Set(mediaCatalog.map((asset) => asset.id)).size).toBe(
      mediaCatalog.length,
    );
    expect(new Set(mediaCatalog.map((asset) => asset.src)).size).toBe(
      mediaCatalog.length,
    );
    expect(mediaCatalog).toHaveLength(107);
    expect(landscapes).toHaveLength(31);
    for (const id of [
      "amber-violet",
      "cobalt-pink",
      "coral-lavender",
      "cyan-tangerine",
      "golden-ridge",
    ]) {
      expect(sceneById(id)).toBeUndefined();
      expect(mediaCatalog.some((asset) => asset.id === id)).toBe(false);
    }
    for (const asset of landscapes) {
      expect(asset.source).toMatch(/^https:\/\/unsplash\.com\//);
      expect(asset.author).toBeTruthy();
      expect(
        readFileSync(`apps/docs/public${asset.src}`).subarray(8, 12).toString(),
      ).toBe("WEBP");
      expect(
        mediaCatalog.find((entry) => entry.id === asset.id)?.category,
      ).toBe("Landscapes");
    }
  });

  it("imports the complete generated cast with source gender labels", () => {
    const provenance = JSON.parse(
      readFileSync(
        new URL(
          "../docs/contributing/media-provenance/troupe-import.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { assets: { id: string; gender: string }[] };
    expect(castPeople).toHaveLength(50);
    expect(castAnimals).toHaveLength(18);
    expect(
      castPeople.filter((asset) => asset.gender === "female"),
    ).toHaveLength(26);
    expect(castPeople.filter((asset) => asset.gender === "male")).toHaveLength(
      20,
    );
    expect(
      castPeople.filter((asset) => asset.gender === "nonbinary"),
    ).toHaveLength(4);
    for (const asset of [...castPeople, ...castAnimals]) {
      expect(asset.gender).toBe(
        provenance.assets.find((source) => source.id === asset.id)?.gender,
      );
      expect(sceneById(asset.id)).toEqual(asset);
    }
  });

  it("excludes retired portraits and lists the active Lugia art", () => {
    const people = mediaCatalog.filter((asset) => asset.category === "People");
    expect(people).toHaveLength(50);
    expect(people.filter((asset) => !asset.gender)).toHaveLength(0);
    for (const id of [
      "sky-freckles",
      "warm-wall",
      "golden-hour",
      "windswept",
      "open-sky",
    ]) {
      expect(sceneById(id)).toBeUndefined();
      expect(mediaCatalog.some((asset) => asset.id === id)).toBe(false);
    }
    expect(
      mediaCatalog.filter((asset) => asset.category === "Animals"),
    ).toHaveLength(18);
    expect(sceneById("moon-tarot")).toBeUndefined();
    expect(sceneById("nymara")).toBeUndefined();
    expect(sceneById("lugia-v")?.src).toBe(
      "/examples/holographic-foil/lugia-v.webp",
    );
    expect(sceneById("pokemon-card-back")?.src).toBe(
      "/examples/holographic-foil/reverse.webp",
    );
    expect(
      mediaCatalog.filter((asset) => asset.category === "Card art"),
    ).toHaveLength(2);
    expect(mediaCatalog.find((asset) => asset.id === "sneaker")?.src).toContain(
      "/examples/products/sneaker.webp",
    );
  });
  it("shares two attributed products with stable IDs and new sources", () => {
    expect(productImages).toHaveLength(2);
    expect(productImages.map((item) => item.id)).toEqual([
      "sneaker",
      "headphones",
    ]);
    for (const item of productImages) {
      const asset = mediaCatalog.find((entry) => entry.id === item.id);
      expect(asset?.src).toBe(item.src);
      expect(asset?.alt).toBe(item.alt);
      expect(item.src).toContain(`/examples/products/${item.id}.webp`);
      expect(asset?.usage).toContain("product-card");
    }
  });
});
