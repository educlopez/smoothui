export const appleComponents = new Set([
  "ambient-fader",
  "app-download-stack",
  "apple-invites",
  "detent-picker",
  "dock",
  "dynamic-island",
  "exposure-slider",
  "focus-image",
  "holographic-foil",
  "mac-terminal",
  "music-toggle",
  "power-off-slide",
  "print-stack",
  "prism-reel",
  "scrubber",
  "siri-orb",
  "squircle",
  "time-machine-stack",
  "unlock-face-id",
  "wallet-card",
]);
export type Change = "New" | "Updated";
export interface CatalogueEntry {
  category: string;
  change?: Change;
  slug: string;
  title: string;
}
export const views = ["AI", "Apple", "New", "Updated"];
export function matchesView(item: CatalogueEntry, view: string | null) {
  if (!view) {
    return true;
  }
  if (view === "Apple") {
    return appleComponents.has(item.slug);
  }
  if (view === "AI") {
    return item.category.startsWith("AI ·");
  }
  return item.category === view || item.change === view;
}
const spaces = /[\s-]+/g;
const searchKey = (value: string) => value.toLowerCase().replace(spaces, "");
/** Ignores case, spaces and hyphens, so "dynamicisland" finds Dynamic Island. */
export function matchesQuery(fields: string[], query: string) {
  const key = searchKey(query);
  return fields.some((field) => searchKey(field).includes(key));
}
