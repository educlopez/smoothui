import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Records when each catalogue entry first appeared. The galleries list newest
 * first and limit the New badge to recent entries, both from these dates.
 *
 * Git is the source of truth, but it is read *here* and committed as JSON rather
 * than read at build time: Vercel shallow-clones, so `git log` on a build machine
 * cannot see when a file was added. The committed manifest is what ships.
 */

interface AddedManifest {
  /** Entry (`components/dock`, `blocks/header-1`) → ISO date it first appeared. */
  added: Record<string, string>;
  generatedAt: string;
  updated: Record<string, string>;
}

const REPO_ROOT = join(import.meta.dirname, "..");
const DOCS_CONTENT_DIR = join(REPO_ROOT, "apps", "docs", "content", "docs");
/** Sections whose pages are catalogue entries. Blocks are listed separately. */
const SECTIONS = ["components", "charts", "primitives", "templates"] as const;
const BLOCKS_DIR = join(REPO_ROOT, "packages", "smoothui", "blocks");
const OUTPUT_PATH = join(
  REPO_ROOT,
  "apps",
  "docs",
  "lib",
  "generated",
  "component-added.json",
);

/**
 * A shallow clone answers every `git log` with silence, which would stamp the
 * whole catalogue as new. Better to refuse than to publish that.
 */
const MISSING_DATE_RATIO_LIMIT = 0.5;

/**
 * Entries older than this are reused from the previous manifest instead of being
 * asked about again.
 *
 * The date a file was added cannot change, so re-running `git log` over the whole
 * catalogue is wasted work — and it is what made this too slow to put in a commit
 * hook. Recent entries are still re-resolved, because a doc stamped "today" while
 * untracked should pick up its real commit date once it lands.
 */
const RESOLVED_ENTRY_TTL_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const FORCE = process.argv.includes("--force");
const MDX_EXTENSION = /\.mdx$/;

const git = (args: string[]): string =>
  execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf-8" }).trim();

interface Entry {
  path: string;
  slug: string;
}

const getSectionEntries = (section: string): Entry[] =>
  readdirSync(join(DOCS_CONTENT_DIR, section))
    .filter((name) => name.endsWith(".mdx") && name !== "index.mdx")
    .sort()
    .map((name) => ({
      path: join(DOCS_CONTENT_DIR, section, name),
      slug: `${section}/${name.replace(MDX_EXTENSION, "")}`,
    }));

/** Several blocks share one docs page, so their own source files are dated. */
const getBlockEntries = (): Entry[] =>
  readdirSync(BLOCKS_DIR, { withFileTypes: true })
    .filter((group) => group.isDirectory())
    .flatMap((group) =>
      readdirSync(join(BLOCKS_DIR, group.name)).map((name) => ({
        path: join(BLOCKS_DIR, group.name, name, "index.tsx"),
        slug: `blocks/${name}`,
      })),
    )
    .filter(({ path }) => existsSync(path))
    .sort((a, b) => a.slug.localeCompare(b.slug, "en"));

/**
 * The date the file was first added, following renames.
 *
 * `--follow` is what makes a rename stay old: `morph-surface.mdx` was
 * `ai-input.mdx`, and renaming a component does not make it new.
 */
const gitAddedDate = (repoPath: string): string | null => {
  try {
    const output = git([
      "log",
      "--diff-filter=A",
      "--follow",
      "--format=%aI",
      "-1",
      "--",
      repoPath,
    ]);
    return output === "" ? null : output;
  } catch {
    return null;
  }
};

const getAddedDate = (
  absolutePath: string,
  stagedRenames: Map<string, string>,
): string | null => {
  const repoPath = relative(REPO_ROOT, absolutePath);
  const direct = gitAddedDate(repoPath);
  if (direct) {
    return direct;
  }

  // Still uncommitted under this name — if it got here by a staged rename, the
  // component's real age lives under its old path.
  const previousPath = stagedRenames.get(repoPath);
  return previousPath ? gitAddedDate(previousPath) : null;
};

/**
 * Staged renames, new path → old path.
 *
 * A rename has no history under its new name until it is committed, so without
 * this a `git mv` would badge an old component as brand new for as long as the
 * move sits in the index.
 */
const getStagedRenames = (): Map<string, string> => {
  const renames = new Map<string, string>();
  try {
    const output = git([
      "diff",
      "--cached",
      "--diff-filter=R",
      "--name-status",
    ]);
    for (const line of output.split("\n")) {
      const [status, from, to] = line.split("\t");
      if (status?.startsWith("R") && from && to) {
        renames.set(to, from);
      }
    }
  } catch {
    // No index, or not a repo — the caller falls back to today's date.
  }
  return renames;
};

const isShallow = (): boolean => {
  try {
    return git(["rev-parse", "--is-shallow-repository"]) === "true";
  } catch {
    return false;
  }
};

const readPreviousManifest = (): Record<string, string> => {
  if (FORCE || !existsSync(OUTPUT_PATH)) {
    return {};
  }
  try {
    const parsed = JSON.parse(
      readFileSync(OUTPUT_PATH, "utf-8"),
    ) as Partial<AddedManifest>;
    return parsed.added ?? {};
  } catch {
    return {};
  }
};

const isSettled = (isoDate: string, nowMs: number): boolean => {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) {
    return false;
  }
  return nowMs - parsed > RESOLVED_ENTRY_TTL_DAYS * MS_PER_DAY;
};

// Read the recent history once, including edits in a working checkout.
const implementationPath =
  /^(?:packages\/smoothui\/components\/([^/]+)\/(?!__tests__\/).*\.tsx?|apps\/docs\/examples\/([^/]+)\.tsx)$/;
function recentUpdates(now: string) {
  const updated: Record<string, string> = {};
  const paths = ["--", "packages/smoothui/components", "apps/docs/examples"];
  const history = git([
    "log",
    "--since=8 days ago",
    "--diff-filter=AM",
    "--format=@%aI",
    "--name-only",
    ...paths,
  ]);
  const working = git([
    "diff",
    "HEAD",
    "--name-only",
    "--diff-filter=AM",
    ...paths,
  ]);
  let stamp = now;
  for (const path of [...working.split("\n"), ...history.split("\n")]) {
    if (path.startsWith("@")) {
      stamp = path.slice(1);
      continue;
    }
    const match = implementationPath.exec(path);
    if (match) {
      updated[`components/${match[1] ?? match[2]}`] ??= stamp;
    }
  }
  return updated;
}

const main = (): void => {
  if (isShallow()) {
    process.stderr.write(
      "Refusing to run in a shallow clone: git cannot see when files were added.\nRun `git fetch --unshallow` first.\n",
    );
    process.exit(1);
  }

  const entries = [
    ...SECTIONS.flatMap(getSectionEntries),
    ...getBlockEntries(),
  ];
  const previous = readPreviousManifest();
  const added: Record<string, string> = {};
  const untracked: string[] = [];
  const now = new Date().toISOString();
  const nowMs = Date.parse(now);

  // Only ask git about entries that could still change. Everything else is
  // carried over, which is what keeps this fast enough for a commit hook.
  const needsResolving = entries.filter(({ slug }) => {
    const existing = previous[slug];
    return !(existing && isSettled(existing, nowMs));
  });

  const stagedRenames =
    needsResolving.length > 0 ? getStagedRenames() : new Map<string, string>();

  for (const entry of entries) {
    const { path, slug } = entry;

    if (!needsResolving.includes(entry)) {
      added[slug] = previous[slug] as string;
      continue;
    }

    const date = getAddedDate(path, stagedRenames);
    if (date) {
      added[slug] = date;
      continue;
    }

    // No commit added it yet, so it is being written right now. Stamping today
    // means a component is badged from the moment it is authored, not only once
    // it has been committed.
    added[slug] = now;
    untracked.push(slug);
  }

  const missingRatio = entries.length ? untracked.length / entries.length : 0;
  if (missingRatio > MISSING_DATE_RATIO_LIMIT) {
    process.stderr.write(
      `Refusing to write: ${untracked.length} of ${entries.length} entries have no add commit.\nThat usually means truncated git history rather than a very productive afternoon.\n`,
    );
    process.exit(1);
  }

  const manifest: AddedManifest = {
    added,
    generatedAt: now,
    updated: recentUpdates(now),
  };
  writeFileSync(OUTPUT_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  process.stdout.write(
    `Wrote ${Object.keys(added).length} entries to ${relative(REPO_ROOT, OUTPUT_PATH)}\n`,
  );
  if (untracked.length > 0) {
    process.stdout.write(
      `Stamped as added today (no commit yet): ${untracked.join(", ")}\n`,
    );
  }
};

main();
