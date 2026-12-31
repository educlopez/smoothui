import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type CatalogueBaseline,
  createCatalogueBadges,
} from "../apps/docs/lib/catalogue-badges/model";
import { isRecent } from "../apps/docs/lib/catalogue-dates";
import { COMPONENT_RENAMES } from "../apps/docs/lib/legacy-registry";

const root = resolve(import.meta.dirname, "..");
const directory = "apps/docs/lib/catalogue-badges";
const updatesFile = `${directory}/updates.json`;
const baselineFile = `${directory}/baseline.json`;
// Charts are catalogue components documented in their own section; their
// slugs carry New/Updated badges exactly like the rest of the catalogue.
const metaPaths = [
  "apps/docs/content/docs/components/meta.json",
  "apps/docs/content/docs/charts/meta.json",
];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const alphabetical = (a: string, b: string) => a.localeCompare(b, "en");
const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

function write(path: string, value: unknown) {
  writeFileSync(resolve(root, path), `${JSON.stringify(value, null, 2)}\n`);
}

function slugsFromMeta(metas: (string | undefined)[]) {
  return metas
    .flatMap((meta) =>
      meta ? (JSON.parse(meta) as { pages: string[] }).pages : [],
    )
    .filter((slug) => slug !== "index" && slugPattern.test(slug))
    .sort(alphabetical);
}

function atRevision(revision: string, path: string): string | undefined {
  return git("ls-tree", "--name-only", revision, "--", path)
    ? git("show", `${revision}:${path}`)
    : undefined;
}

function ledger(value: string | undefined): Record<string, string[]> {
  return value ? (JSON.parse(value) as Record<string, string[]>) : {};
}

function snapshot(previousMain: string): CatalogueBaseline {
  const slugs = slugsFromMeta(
    metaPaths.map((path) => atRevision(previousMain, path)),
  );
  if (!slugs.length) {
    throw new Error("The published catalogue is empty; refusing to rotate.");
  }
  const publishedUpdates = ledger(atRevision(previousMain, updatesFile));
  return {
    previousMain,
    slugs,
    updateIds: Object.keys(publishedUpdates).sort(alphabetical),
  };
}

function rotate() {
  const previousMain = git("rev-parse", "--verify", "origin/main^{commit}");
  const baseline = snapshot(previousMain);
  write(baselineFile, baseline);
  process.stdout.write(
    `Captured ${baseline.slugs.length} components from origin/main (${previousMain.slice(0, 8)}).\n`,
  );
}

function verify(
  base: string,
  branch: string,
  current: string[],
  updates: Record<string, string[]>,
) {
  const previous = ledger(atRevision(base, updatesFile));
  for (const [id, slugs] of Object.entries(previous)) {
    if (JSON.stringify(updates[id]) !== JSON.stringify(slugs)) {
      throw new Error(`Committed update entry is immutable: ${id}`);
    }
  }
  for (const [id, slugs] of Object.entries(updates)) {
    if (
      !(
        Object.hasOwn(previous, id) ||
        (slugPattern.test(id) &&
          slugs.length &&
          slugs.every((slug) => current.includes(slug)))
      )
    ) {
      throw new Error(
        `Invalid new update entry: ${id}. Use catalogue:badges mark with current slugs.`,
      );
    }
  }
  if (branch !== "main") {
    return;
  }
  const old = atRevision(base, baselineFile);
  const next = JSON.parse(
    readFileSync(resolve(root, baselineFile), "utf8"),
  ) as CatalogueBaseline;
  if (old && JSON.stringify(JSON.parse(old)) === JSON.stringify(next)) {
    return;
  }
  const expected = snapshot(git("rev-parse", "--verify", `${base}^{commit}`));
  if (JSON.stringify(expected) !== JSON.stringify(next)) {
    throw new Error(
      "Catalogue rotation is stale. Fetch origin/main, rerun catalogue:badges rotate and commit the new snapshot.",
    );
  }
}

function mark(
  id: string | undefined,
  slugs: string[],
  current: string[],
  updates: Record<string, string[]>,
) {
  if (!(id && slugPattern.test(id) && slugs.length)) {
    throw new Error("Pass a unique change id and at least one component slug.");
  }
  if (Object.hasOwn(updates, id)) {
    throw new Error(`Update id already exists: ${id}. Use a new id.`);
  }
  for (const slug of slugs) {
    if (!current.includes(slug)) {
      throw new Error(`Unknown component: ${slug}`);
    }
  }
  const entries = Object.entries({
    ...updates,
    [id]: Array.from(new Set(slugs)).sort(alphabetical),
  });
  entries.sort(([a], [b]) => a.localeCompare(b, "en"));
  write(updatesFile, Object.fromEntries(entries));
}

function main() {
  const [command, id, ...slugs] = process.argv.slice(2);
  if (command === "rotate" && !id) {
    rotate();
    return;
  }
  const current = slugsFromMeta(
    metaPaths.map((path) => readFileSync(resolve(root, path), "utf8")),
  );
  const updates = ledger(readFileSync(resolve(root, updatesFile), "utf8"));
  if (command === "verify" && id && slugs.length === 1) {
    verify(id, slugs[0], current, updates);
    return;
  }
  if (command === "mark") {
    mark(id, slugs, current, updates);
    return;
  }
  if (command !== "status" || id) {
    throw new Error(
      "Usage: pnpm catalogue:badges mark <id> <slug...> | status | rotate",
    );
  }
  const baseline = JSON.parse(
    readFileSync(resolve(root, baselineFile), "utf8"),
  ) as CatalogueBaseline;
  const badge = createCatalogueBadges(
    baseline,
    updates,
    COMPONENT_RENAMES,
    (slug) => isRecent(`components/${slug}`),
  );
  for (const slug of current) {
    const state = badge(slug);
    if (state) {
      process.stdout.write(`${state}\t${slug}\n`);
    }
  }
}

main();
