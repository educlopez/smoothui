import manifest from "./generated/component-added.json";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Anything added this close to the latest addition counts as recent. */
const RECENT_DAYS = 14;

const times = new Map(
  Object.entries(manifest.added).map(([key, date]) => [key, Date.parse(date)]),
);
const latest = Math.max(...times.values());

/** Components and charts share one slug space but live in two sections. */
const timeOf = (key: string) =>
  times.get(key) ?? times.get(key.replace("components/", "charts/")) ?? latest;

/**
 * Measured from the latest addition instead of today, so a rebuild on another
 * day cannot change the badges.
 */
export const isRecentDate = (date: Date) =>
  latest - date.getTime() < RECENT_DAYS * DAY_MS;

/** `key` is `section/slug`; an entry the manifest lacks counts as the latest. */
export const isRecent = (key: string) => isRecentDate(new Date(timeOf(key)));

export const addedDate = (key: string) => new Date(timeOf(key)).toISOString();

/** Newest first; entries added together keep alphabetical order. */
export const byNewest = (
  a: { key: string; title: string },
  b: { key: string; title: string },
) =>
  timeOf(b.key) - timeOf(a.key) ||
  a.title.localeCompare(b.title, "en", { numeric: true });
