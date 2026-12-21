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
export const views = ["Apple", "New", "Updated"];
export function matchesView(item: CatalogueEntry, view: string | null) {
  if (!view) {
    return true;
  }
  if (view === "Apple") {
    return appleComponents.has(item.slug);
  }
  return item.category === view || item.change === view;
}
const spaces = /[\s-]+/g;
export function searchEntries(
  items: CatalogueEntry[],
  view: string,
  query: string,
) {
  const key = query.toLowerCase().replace(spaces, "");
  return items.filter(
    (item) =>
      matchesView(item, view) &&
      [item.title, item.slug, item.category].some((v) =>
        v.toLowerCase().replace(spaces, "").includes(key),
      ),
  );
}
