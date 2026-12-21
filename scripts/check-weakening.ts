// Fails when a diff weakens the checks that guard this repository: a skipped
// or focused test, a lint or type suppression without a reason, an ESLint
// directive (it does not silence Biome), a CI step allowed to fail, a hook
// bypass, or a wider ignore list. It complements
// gitleaks and the lockfile audit: those catch bad content, this one catches a
// change that turns a check green by switching it off.
//
// Scope: only lines the diff adds. Existing suppressions are not re-litigated,
// and deleting a test is left to review.
//
// A legitimate exception is a human decision, not a code comment: the PR body
// explains it and the maintainer adds the `weakens-checks` label. CI then
// reports the findings as warnings instead of failing.
//
// Runs on the runner's Node with no installed packages, before any candidate
// dependency is installed: `node scripts/check-weakening.ts --base <ref>`.

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import process from "node:process";

export const ALLOW_LABEL = "weakens-checks";

export interface AddedLine {
  file: string;
  line: number;
  text: string;
}

export interface Finding extends AddedLine {
  message: string;
  rule: string;
}

interface Rule {
  appliesTo: (file: string) => boolean;
  id: string;
  matches: (text: string) => boolean;
  message: string;
}

// The checker and its fixtures spell out every pattern it looks for.
const SELF_FILES = new Set([
  "scripts/check-weakening.ts",
  "scripts/check-weakening.test.ts",
]);

const CODE_FILE = /\.(?:[cm]?[jt]sx?|css|scss|jsonc?|astro|vue|svelte)$/;
const PROSE_FILE = /\.(?:md|mdx|txt)$/;
const WORKFLOW_FILE = /^\.github\/.*\.ya?ml$|(?:^|\/)action\.ya?ml$/;
const SHELL_FILE = /^\.husky\/|\.(?:sh|bash|zsh)$/;
const BIOME_CONFIG = /(?:^|\/)biome\.jsonc?$/;
const TEST_FILE =
  /\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)(?:__tests__|tests|e2e)\/.*\.[cm]?[jt]sx?$/;
const TEST_RUNNER_CONFIG =
  /(?:^|\/)(?:vitest|vite|playwright)[\w.-]*\.config\.[cm]?[jt]s$/;
const TSCONFIG = /(?:^|\/)tsconfig[\w.-]*\.json$/;
const GITLEAKS_IGNORE = /(?:^|\/)\.gitleaksignore$/;
const GITLEAKS_CONFIG = /(?:^|\/)\.?gitleaks\.toml$/;

// Vitest and Playwright modifiers. Jasmine's `xit` / `fit` are left out: neither
// runner has them, and `fit()` is a common canvas helper name here.
const TEST_MODIFIER =
  /\b(?:describe|it|test|suite|bench)(?:\.(?:concurrent|sequential|serial|parallel|describe))*\.(?:skip|only|todo|fixme|fail|fails|skipIf|runIf)\b/;

const MIN_REASON_LENGTH = 10;
const PLACEHOLDER_REASONS = new Set([
  "<explanation>",
  "explanation",
  "fixme",
  "ignore",
  "n/a",
  "temp",
  "temporary",
  "todo",
  "wip",
]);
const COMMENT_CLOSER = /\s*(?:\*\/|-->|\}\s*\*\/)\s*$/;
const BIOME_SUPPRESSION =
  /biome-ignore(?!-end)(?:-all|-start)?\b[^:\n]*(?::(.*))?$/;
const TS_EXPECT_ERROR = /@ts-expect-error\b(.*)$/;
const TS_DISABLE = /@ts-(?:ignore|nocheck)\b/;
const ESLINT_DISABLE =
  /(?:\/\/|\/\*)[^\n]*\beslint-disable(?:-next-line|-line)?\b/;
const STRING_LITERAL = /(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g;
const COMMENT_LINE = /^\s*(?:#|\/\/|\/\*|\*)/;
const REASON_LEAD = /^[\s:-]+/;
const PACKAGE_JSON = /(?:^|\/)package\.json$/;
const CONTINUE_ON_ERROR = /^\s*-?\s*continue-on-error:\s*(?!false\b)\S/;
const IF_FALSE = /^\s*-?\s*if:\s*(?:\$\{\{\s*)?false\b/;
const PATHS_IGNORE = /^\s*paths-ignore:/;
// `:` is not a word character, so it ends at a shell token boundary instead.
const SWALLOWED_FAILURE = /\|\|\s*(?:(?:true|exit\s+0)\b|:(?=[\s;&|)"'`]|$))/;
const HOOK_BYPASS = /--no-verify\b|\bHUSKY=0\b/;
const UNFROZEN_LOCKFILE = /--no-frozen-lockfile\b|--frozen-lockfile=false\b/;
const BIOME_NEGATED_GLOB = /"![^"]+"/;
const BIOME_RULE_OFF = /:\s*"off"/;
const BIOME_DISABLED = /"enabled"\s*:\s*false/;
const TEST_SCOPE_KEY = /\b(?:exclude|testIgnore)\b/;
// `passWithNoTests: false` makes an empty run fail, so only other values widen.
const PASS_WITH_NO_TESTS = /\bpassWithNoTests\b(?!\s*:\s*false\b)/;
const TS_STRICTNESS_OFF =
  /"(?:strict|strictNullChecks|noImplicitAny)"\s*:\s*false/;
const DIFF_PREFIX = /^b\//;
// Git ends the `+++` path with a TAB when the name contains a space.
const HEADER_TRAILER = /\t$/;
const QUOTED_ESCAPE = /\\(["\\])/g;
const HUNK_HEADER = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

const isComment = (text: string) => COMMENT_LINE.test(text);

const isWeakReason = (raw: string | undefined) => {
  const reason = (raw ?? "")
    .replace(COMMENT_CLOSER, "")
    .replace(REASON_LEAD, "")
    .trim();
  return (
    reason.length < MIN_REASON_LENGTH ||
    PLACEHOLDER_REASONS.has(reason.toLowerCase())
  );
};

const isCode = (file: string) => CODE_FILE.test(file);
const isWorkflow = (file: string) => WORKFLOW_FILE.test(file);
const runsCommands = (file: string) =>
  isWorkflow(file) || SHELL_FILE.test(file) || PACKAGE_JSON.test(file);

export const RULES: readonly Rule[] = [
  {
    appliesTo: (file) => TEST_FILE.test(file),
    id: "test-skipped",
    matches: (text) => TEST_MODIFIER.test(text),
    message:
      "Skips, focuses or marks a test as expected to fail, so the suite no longer runs it as written.",
  },
  {
    appliesTo: (file) => isCode(file) || BIOME_CONFIG.test(file),
    id: "biome-ignore-without-reason",
    matches: (text) => {
      const match = BIOME_SUPPRESSION.exec(text);
      return match !== null && isWeakReason(match[1]);
    },
    message: `Suppresses a Biome rule without a reason. Write why after the colon (at least ${MIN_REASON_LENGTH} characters).`,
  },
  {
    appliesTo: isCode,
    id: "ts-check-disabled",
    matches: (text) => TS_DISABLE.test(text),
    message:
      "Turns off type checking. Use `@ts-expect-error` with a reason, so the suppression fails once the error is gone.",
  },
  {
    appliesTo: isCode,
    id: "ts-expect-error-without-reason",
    matches: (text) => {
      const match = TS_EXPECT_ERROR.exec(text);
      return match !== null && isWeakReason(match[1]);
    },
    message: `Expects a type error without a reason. Write why after the directive (at least ${MIN_REASON_LENGTH} characters).`,
  },
  {
    appliesTo: isCode,
    id: "eslint-disable",
    matches: (text) => ESLINT_DISABLE.test(text.replace(STRING_LITERAL, "''")),
    message:
      "ESLint directives do not silence Biome. Remove `eslint-disable`, or replace it with `biome-ignore` and a reason of at least 10 characters.",
  },
  {
    appliesTo: isWorkflow,
    id: "ci-step-may-fail",
    matches: (text) => CONTINUE_ON_ERROR.test(text) && !isComment(text),
    message: "Lets a CI step or job fail without failing the run.",
  },
  {
    appliesTo: isWorkflow,
    id: "ci-job-disabled",
    matches: (text) => IF_FALSE.test(text),
    message: "Disables a CI job or step with `if: false`.",
  },
  {
    appliesTo: isWorkflow,
    id: "ci-paths-ignored",
    matches: (text) => PATHS_IGNORE.test(text),
    message: "Skips a workflow for some paths, so changes there go unchecked.",
  },
  {
    appliesTo: runsCommands,
    id: "command-failure-swallowed",
    matches: (text) => SWALLOWED_FAILURE.test(text) && !isComment(text),
    message: "Swallows a command's failure with `|| true`.",
  },
  {
    appliesTo: (file) => !PROSE_FILE.test(file),
    id: "hook-bypassed",
    matches: (text) => HOOK_BYPASS.test(text),
    message: "Bypasses the git hooks (`--no-verify` or `HUSKY=0`).",
  },
  {
    appliesTo: (file) => !PROSE_FILE.test(file),
    id: "lockfile-unfrozen",
    matches: (text) => UNFROZEN_LOCKFILE.test(text),
    message:
      "Installs without the frozen lockfile, so the lockfile audit no longer covers what runs.",
  },
  {
    appliesTo: (file) => BIOME_CONFIG.test(file),
    id: "biome-scope-widened",
    matches: (text) =>
      !isComment(text) &&
      (BIOME_NEGATED_GLOB.test(text) ||
        BIOME_RULE_OFF.test(text) ||
        BIOME_DISABLED.test(text)),
    message: "Excludes files from Biome or turns a rule off.",
  },
  {
    appliesTo: (file) => TEST_RUNNER_CONFIG.test(file),
    id: "test-scope-widened",
    matches: (text) =>
      !isComment(text) &&
      (TEST_SCOPE_KEY.test(text) || PASS_WITH_NO_TESTS.test(text)),
    message: "Excludes tests from the runner, or lets it pass with none.",
  },
  {
    appliesTo: (file) => TSCONFIG.test(file),
    id: "typescript-strictness-lowered",
    matches: (text) => TS_STRICTNESS_OFF.test(text),
    message: "Lowers TypeScript strictness.",
  },
  {
    appliesTo: (file) =>
      GITLEAKS_IGNORE.test(file) || GITLEAKS_CONFIG.test(file),
    id: "secret-scan-allowlisted",
    matches: (text) => text.trim() !== "" && !isComment(text),
    message: "Adds a gitleaks exception.",
  },
];

const unquotePath = (raw: string) => {
  const header = raw.replace(HEADER_TRAILER, "");
  const path = header.startsWith('"')
    ? header.slice(1, -1).replace(QUOTED_ESCAPE, "$1")
    : header;
  return path.replace(DIFF_PREFIX, "");
};

/** Reads `git diff --unified=0` output and returns the lines it adds. */
export const parseAddedLines = (diff: string): AddedLine[] => {
  const added: AddedLine[] = [];
  let file: string | null = null;
  let line = 0;
  let inHunk = false;

  for (const raw of diff.split("\n")) {
    if (raw.startsWith("diff --git ")) {
      file = null;
      inHunk = false;
      continue;
    }
    if (!inHunk && raw.startsWith("+++ ")) {
      const target = raw.slice(4);
      file = target === "/dev/null" ? null : unquotePath(target);
      continue;
    }
    const hunk = HUNK_HEADER.exec(raw);
    if (hunk) {
      inHunk = true;
      line = Number(hunk[1]);
      continue;
    }
    if (!(inHunk && file)) {
      continue;
    }
    if (raw.startsWith("+")) {
      added.push({ file, line, text: raw.slice(1) });
      line += 1;
    } else if (raw.startsWith(" ")) {
      line += 1;
    }
  }
  return added;
};

export const findWeakenings = (added: readonly AddedLine[]): Finding[] => {
  const findings: Finding[] = [];
  for (const entry of added) {
    if (SELF_FILES.has(entry.file)) {
      continue;
    }
    for (const rule of RULES) {
      if (rule.appliesTo(entry.file) && rule.matches(entry.text)) {
        findings.push({ ...entry, message: rule.message, rule: rule.id });
      }
    }
  }
  return findings;
};

const escapeAnnotation = (value: string) =>
  value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

const escapeProperty = (value: string) =>
  escapeAnnotation(value).replace(/:/g, "%3A").replace(/,/g, "%2C");

const escapeCell = (value: string) =>
  value.trim().replace(/\|/g, "\\|").replace(/`/g, "'").slice(0, 120);

const summarize = (findings: readonly Finding[], allowed: boolean) => {
  if (findings.length === 0) {
    return "### Check weakening\n\nNo added line weakens a check.\n";
  }
  const verdict = allowed
    ? `Allowed by the \`${ALLOW_LABEL}\` label. Each line below needs its reason in the PR body.`
    : `Failing. Remove these lines, or explain them in the PR body and ask the maintainer to add the \`${ALLOW_LABEL}\` label.`;
  const rows = findings.map(
    (f) =>
      `| \`${f.file}:${f.line}\` | ${f.rule} | \`${escapeCell(f.text)}\` |`,
  );
  return [
    "### Check weakening",
    "",
    verdict,
    "",
    "| Where | Rule | Added line |",
    "| --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
};

const readArgs = (argv: readonly string[]) => {
  const args = { base: "origin/develop", head: "HEAD" };
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i + 1];
    if (argv[i] === "--base" && value) {
      args.base = value;
      i += 1;
    } else if (argv[i] === "--head" && value) {
      args.head = value;
      i += 1;
    }
  }
  return args;
};

const main = () => {
  const { base, head } = readArgs(process.argv.slice(2));
  const allowed = process.env.WEAKENING_ALLOWED === "true";
  const diff = execFileSync(
    "git",
    [
      "diff",
      "--unified=0",
      "--no-color",
      "--no-ext-diff",
      "--find-renames",
      `${base}...${head}`,
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  const findings = findWeakenings(parseAddedLines(diff));
  const level = allowed ? "warning" : "error";
  const inActions = process.env.GITHUB_ACTIONS === "true";

  for (const f of findings) {
    if (inActions) {
      process.stdout.write(
        `::${level} file=${escapeProperty(f.file)},line=${f.line},title=${escapeProperty(f.rule)}::${escapeAnnotation(f.message)}\n`,
      );
    } else {
      process.stdout.write(
        `${f.file}:${f.line} [${f.rule}] ${f.message}\n  ${f.text.trim()}\n`,
      );
    }
  }

  const summary = summarize(findings, allowed);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
  process.stdout.write(
    findings.length === 0
      ? `No added line in ${base}...${head} weakens a check.\n`
      : `\n${summary}`,
  );
  if (findings.length > 0 && !allowed) {
    process.exitCode = 1;
  }
};

if (import.meta.main) {
  main();
}
