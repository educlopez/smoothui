import { describe, expect, it } from "vitest";
import { type CatalogueEntry, searchEntries } from "../component-filters";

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
    for (const filter of ["Interface", "Apple", "Updated"]) {
      expect(searchEntries(items, filter, "dynamicISLAND")).toEqual([items[0]]);
    }
  });
  it("combines change and search and resets without duplicates", () => {
    expect(searchEntries(items, "New", "Dynamic")).toEqual([]);
    expect(searchEntries(items, "New", "Spin-Bloom")).toEqual([items[1]]);
    expect(searchEntries(items, "", " ")).toEqual(items);
  });
});
