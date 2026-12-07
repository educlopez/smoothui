import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHANGELOG, formatChangelogVersion } from "../changelog-data";

const ENTRY =
  /^## ([^\n]+)\n\n<ChangelogEntry date="([^"]+)" version="([^"]+)" title="([^"]+)">$/gm;
const CHANGELOG_PATH = "/docs/guides/changelog";
const NOTIFICATION_BASELINE = "4.0.0";

const page = readFileSync(
  new URL("../../content/docs/guides/changelog.mdx", import.meta.url),
  "utf8"
);
const notes = Array.from(
  page.matchAll(ENTRY),
  ([, heading, date, version, title]) => ({
    date,
    href: `${CHANGELOG_PATH}#${heading.toLowerCase().replaceAll(".", "").replaceAll(" ", "-")}`,
    title,
    version,
  })
);
const notifications = CHANGELOG.map(({ date, href, title, version }) => ({
  date,
  href,
  title,
  version,
}));

describe("website changelog", () => {
  it.each([
    ["3.6.0", "v3.6.0"],
    ["December 2026", "December 2026"],
    ["Nov 2026", "Nov 2026"],
    ["Unreleased", "Unreleased"],
  ])("formats the bell label %s as %s", (version, label) => {
    expect(formatChangelogVersion(version)).toBe(label);
  });

  it("announces every release from the registry rename onward, in page order", () => {
    const baseline = notes.findIndex(
      ({ version }) => version === NOTIFICATION_BASELINE
    );
    expect(baseline).toBeGreaterThanOrEqual(0);
    expect(notes).toHaveLength(page.split("<ChangelogEntry ").length - 1);
    expect(notifications.slice(0, baseline + 1)).toEqual(
      notes.slice(0, baseline + 1)
    );
  });

  it("keeps bell metadata and links in sync, with unique IDs and newest dates first", () => {
    expect(new Set(CHANGELOG.map(({ id }) => id)).size).toBe(CHANGELOG.length);
    const dates = notifications.map(({ date }) => Date.parse(date));
    expect(dates.every(Number.isFinite)).toBe(true);
    expect(dates).toEqual(dates.toSorted((left, right) => right - left));
    expect(new Set(notes.map(({ href }) => href)).size).toBe(notes.length);

    for (const notification of notifications) {
      expect(notes).toContainEqual(notification);
    }
  });
});
