import { describe, expect, it } from "vitest";
import {
  type AddedLine,
  findWeakenings,
  parseAddedLines,
} from "./check-weakening";

// GitHub Actions expressions, not JavaScript template placeholders.
// biome-ignore lint/suspicious/noTemplateCurlyInString: a workflow expression fixture
const CONTINUE_ON_MATRIX = "    continue-on-error: ${{ matrix.experimental }}";
// biome-ignore lint/suspicious/noTemplateCurlyInString: a workflow expression fixture
const IF_FALSE_EXPRESSION = "    if: ${{ false }}";

const rulesFor = (file: string, text: string) =>
  findWeakenings([{ file, line: 1, text }]).map((finding) => finding.rule);

describe("parseAddedLines", () => {
  it("returns only added lines with their new line numbers", () => {
    const diff = [
      "diff --git a/src/a.ts b/src/a.ts",
      "index 111..222 100644",
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -3,0 +4,2 @@ export const a = 1;",
      "+const b = 2;",
      "+const c = 3;",
      "@@ -10 +12 @@",
      "-old",
      "+new",
    ].join("\n");

    expect(parseAddedLines(diff)).toEqual<AddedLine[]>([
      { file: "src/a.ts", line: 4, text: "const b = 2;" },
      { file: "src/a.ts", line: 5, text: "const c = 3;" },
      { file: "src/a.ts", line: 12, text: "new" },
    ]);
  });

  it("treats an added line that starts with ++ as content, not a header", () => {
    const diff = [
      "diff --git a/x.sh b/x.sh",
      "--- a/x.sh",
      "+++ b/x.sh",
      "@@ -0,0 +1 @@",
      "+++ counter",
    ].join("\n");

    expect(parseAddedLines(diff)).toEqual([
      { file: "x.sh", line: 1, text: "++ counter" },
    ]);
  });

  it("strips the TAB git adds after a path with spaces", () => {
    const diff = [
      "diff --git a/my file.test.ts b/my file.test.ts",
      "--- /dev/null",
      "+++ b/my file.test.ts\t",
      "@@ -0,0 +1 @@",
      "+it.skip('x')",
    ].join("\n");

    expect(findWeakenings(parseAddedLines(diff))).toMatchObject([
      { file: "my file.test.ts", rule: "test-skipped" },
    ]);
  });

  it("ignores deleted files", () => {
    const diff = [
      "diff --git a/gone.ts b/gone.ts",
      "--- a/gone.ts",
      "+++ /dev/null",
      "@@ -1 +0,0 @@",
      "-it.skip('x')",
    ].join("\n");

    expect(parseAddedLines(diff)).toEqual([]);
  });
});

describe("findWeakenings", () => {
  it.each([
    "it.skip('renders', () => {})",
    "test.only('renders', () => {})",
    "describe.skip('suite', () => {})",
    "it.todo('later')",
    "test.describe.only('suite', () => {})",
    "it.concurrent.skip('x', () => {})",
    "it.skipIf(process.env.CI)('x', () => {})",
    "test.fixme('flaky on CI')",
    "  test.skip(browserName === 'webkit', 'no webgl');",
  ])("flags a skipped or focused test: %s", (text) => {
    expect(rulesFor("packages/x/__tests__/x.test.tsx", text)).toContain(
      "test-skipped",
    );
  });

  it("does not flag ordinary test calls or lookalikes", () => {
    expect(rulesFor("a.test.ts", "it('renders', () => {})")).toEqual([]);
    expect(rulesFor("a.test.ts", "it.each([1, 2])('n=%s', () => {})")).toEqual(
      [],
    );
    expect(rulesFor("a.ts", "const skipped = rows.skip(2);")).toEqual([]);
    expect(rulesFor("a.test.ts", "fit();")).toEqual([]);
    expect(rulesFor("src/canvas.tsx", "test.skip(name)")).toEqual([]);
  });

  it.each([
    "// biome-ignore lint/suspicious/noExplicitAny:",
    "// biome-ignore lint/suspicious/noExplicitAny",
    "// biome-ignore lint/suspicious/noExplicitAny: <explanation>",
    "// biome-ignore lint/suspicious/noExplicitAny: todo",
    "{/* biome-ignore lint/a11y/useAltText: ok */}",
    "// biome-ignore-all lint/style: fix",
  ])("flags a Biome suppression without a reason: %s", (text) => {
    expect(rulesFor("packages/x/index.tsx", text)).toContain(
      "biome-ignore-without-reason",
    );
  });

  it("accepts a Biome suppression with a real reason", () => {
    expect(
      rulesFor(
        "packages/x/index.tsx",
        "// biome-ignore lint/suspicious/noArrayIndexKey: lines have no stable id",
      ),
    ).toEqual([]);
    expect(
      rulesFor(
        "app/x.css",
        "/* biome-ignore lint/style/noImportantStyles: overrides the vendor sheet */",
      ),
    ).toEqual([]);
  });

  it("flags ESLint directives, which do not silence Biome", () => {
    expect(
      rulesFor("a.tsx", "// eslint-disable-next-line no-explicit-any"),
    ).toEqual(["eslint-disable"]);
    expect(
      rulesFor("a.tsx", "/* eslint-disable react/no-array-index-key */"),
    ).toEqual(["eslint-disable"]);
    expect(
      rulesFor("a.tsx", "const value = 1; // eslint-disable-line"),
    ).toEqual(["eslint-disable"]);
    expect(
      rulesFor("a.tsx", "{/* eslint-disable react/no-array-index-key */}"),
    ).toEqual(["eslint-disable"]);
    expect(rulesFor("a.tsx", 'const text = "eslint-disable";')).toEqual([]);
    expect(rulesFor("a.tsx", 'const text = "// eslint-disable";')).toEqual([]);
    expect(
      rulesFor("docs/guide.mdx", "Use eslint-disable-next-line sparingly."),
    ).toEqual([]);
  });

  it("flags TypeScript suppressions that switch checking off", () => {
    expect(rulesFor("a.ts", "// @ts-ignore")).toEqual(["ts-check-disabled"]);
    expect(rulesFor("a.ts", "// @ts-nocheck")).toEqual(["ts-check-disabled"]);
    expect(rulesFor("a.ts", "// @ts-expect-error")).toEqual([
      "ts-expect-error-without-reason",
    ]);
    expect(
      rulesFor(
        "a.ts",
        "// @ts-expect-error the fixture passes a wrong type on purpose",
      ),
    ).toEqual([]);
  });

  it("flags CI steps allowed to fail, disabled or path-filtered", () => {
    const workflow = ".github/workflows/test.yml";
    expect(rulesFor(workflow, "        continue-on-error: true")).toEqual([
      "ci-step-may-fail",
    ]);
    expect(rulesFor(workflow, CONTINUE_ON_MATRIX)).toEqual([
      "ci-step-may-fail",
    ]);
    expect(rulesFor(workflow, "        continue-on-error: false")).toEqual([]);
    expect(rulesFor(workflow, "    if: false")).toEqual(["ci-job-disabled"]);
    expect(rulesFor(workflow, IF_FALSE_EXPRESSION)).toEqual([
      "ci-job-disabled",
    ]);
    expect(rulesFor(workflow, "    paths-ignore:")).toEqual([
      "ci-paths-ignored",
    ]);
    expect(rulesFor(workflow, "        run: pnpm check || true")).toEqual([
      "command-failure-swallowed",
    ]);
    expect(
      rulesFor(".github/actions/setup/action.yml", "  continue-on-error: true"),
    ).toEqual(["ci-step-may-fail"]);
  });

  it("does not flag continue-on-error outside workflows", () => {
    expect(rulesFor("docs/ci.md", "continue-on-error: true")).toEqual([]);
  });

  it("flags hook bypasses and unfrozen installs outside prose", () => {
    expect(rulesFor(".husky/pre-commit", "git commit --no-verify")).toEqual([
      "hook-bypassed",
    ]);
    expect(rulesFor("package.json", '"ship": "HUSKY=0 git push"')).toEqual([
      "hook-bypassed",
    ]);
    expect(
      rulesFor(
        ".github/workflows/test.yml",
        "run: pnpm install --no-frozen-lockfile",
      ),
    ).toEqual(["lockfile-unfrozen"]);
    expect(rulesFor("AGENTS.md", "Never commit with --no-verify.")).toEqual([]);
  });

  it("swallowed failures count only where commands run", () => {
    expect(rulesFor("package.json", '"lint": "biome check || true"')).toEqual([
      "command-failure-swallowed",
    ]);
    expect(rulesFor(".husky/pre-commit", "pnpm check || :")).toEqual([
      "command-failure-swallowed",
    ]);
    expect(
      rulesFor(".github/workflows/test.yml", "run: pnpm check || :; echo done"),
    ).toEqual(["command-failure-swallowed"]);
    expect(rulesFor("src/a.ts", "const on = flag || true;")).toEqual([]);
  });

  it("flags wider Biome, test-runner and secret-scan ignores", () => {
    expect(rulesFor("biome.jsonc", '      "!apps/docs/legacy",')).toEqual([
      "biome-scope-widened",
    ]);
    expect(rulesFor("biome.jsonc", '        "noExplicitAny": "off",')).toEqual([
      "biome-scope-widened",
    ]);
    expect(
      rulesFor("biome.jsonc", '        "noExplicitAny": "error",'),
    ).toEqual([]);
    expect(
      rulesFor(
        "vitest.risk.config.ts",
        '    exclude: ["scripts/flaky.test.ts"],',
      ),
    ).toEqual(["test-scope-widened"]);
    expect(
      rulesFor("vitest.risk.config.ts", "    passWithNoTests: true,"),
    ).toEqual(["test-scope-widened"]);
    expect(
      rulesFor("vitest.risk.config.ts", "    passWithNoTests: false,"),
    ).toEqual([]);
    expect(
      rulesFor("playwright.config.ts", "  testIgnore: /docs-mobile/,"),
    ).toEqual(["test-scope-widened"]);
    expect(rulesFor(".gitleaksignore", "abc123:src/a.ts:jwt:4")).toEqual([
      "secret-scan-allowlisted",
    ]);
    expect(rulesFor(".gitleaksignore", "# reviewed on 2026-12-12")).toEqual([]);
    expect(
      rulesFor("packages/x/tsconfig.json", '    "strictNullChecks": false'),
    ).toEqual(["typescript-strictness-lowered"]);
    expect(
      rulesFor("packages/x/tsconfig.json", '  "exclude": ["node_modules"]'),
    ).toEqual([]);
  });

  it("does not flag the checker's own source and fixtures", () => {
    expect(
      findWeakenings([
        { file: "scripts/check-weakening.ts", line: 1, text: "it.skip('x')" },
        {
          file: "scripts/check-weakening.test.ts",
          line: 1,
          text: "continue-on-error: true",
        },
      ]),
    ).toEqual([]);
  });
});
