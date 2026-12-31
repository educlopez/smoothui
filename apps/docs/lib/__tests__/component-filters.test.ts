import { describe, expect, it } from "vitest";
import {
  type CatalogueEntry,
  matchesQuery,
  matchesView,
} from "../component-filters";

const items: CatalogueEntry[] = [
  {
    category: "Interface",
    change: "Updated",
    slug: "dynamic-island",
    title: "Dynamic Island",
  },
  {
    category: "3D & Tactile",
    change: "New",
    slug: "spin-bloom",
    title: "Spin Bloom",
  },
];
describe("component discovery", () => {
  it("keeps Apple entries in their original category", () => {
    for (const view of ["Interface", "Apple", "Updated"]) {
      expect(items.filter((item) => matchesView(item, view))).toEqual([
        items[0],
      ]);
    }
    expect(items.filter((item) => matchesView(item, null))).toEqual(items);
  });
  it("searches past case, spaces and hyphens", () => {
    const search = (query: string) =>
      items.filter(({ slug, title }) => matchesQuery([title, slug], query));
    expect(search("dynamicISLAND")).toEqual([items[0]]);
    expect(search("Spin-Bloom")).toEqual([items[1]]);
    expect(search(" ")).toEqual(items);
    expect(search("missing")).toEqual([]);
  });
});
