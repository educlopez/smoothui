// Fails when shipped SmoothUI library source silences TypeScript with a
// ts-expect-error directive. #367 replaced two such comments in tweet-card
// with a typed card thumbnail helper. Tests may still expect a type error.
//
//   node scripts/library-ts-expect-error.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const LIBRARY_ROOT = path.join(ROOT, "packages/smoothui");
const SCAN_DIRS = [
  "components",
  "blocks",
  "templates",
  "lib",
  "hooks",
] as const;
const SKIP_DIRS = new Set(["__tests__", "dist", "node_modules"]);
const SOURCE_FILE = /\.tsx?$/;
const TEST_FILE = /\.(?:test|spec)\.tsx?$/;
const EXPECT_ERROR_TOKEN = ["@ts", "expect-error"].join("-");
const EXPECT_ERROR = new RegExp(`${EXPECT_ERROR_TOKEN}\\b`);

export interface TsExpectErrorFinding {
  column: number;
  file: string;
  line: number;
  text: string;
}

const walk = (dir: string, files: string[]) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
      continue;
    }
    if (SOURCE_FILE.test(entry.name) && !TEST_FILE.test(entry.name)) {
      files.push(full);
    }
  }
};

const collectCommentRanges = (source: string, ast: ts.SourceFile) => {
  const ranges: ts.CommentRange[] = [];
  const seen = new Set<string>();
  const add = (found: ts.CommentRange[] | undefined) => {
    for (const range of found ?? []) {
      const key = `${range.pos}:${range.end}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      ranges.push(range);
    }
  };
  // Every comment sits in front of some token, braces included. JSX text is
  // the exception: slashes in it are content, not a comment.
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) || ts.isJSDoc(node)) {
      return;
    }
    const children = node.getChildren(ast);
    // Attached JSDoc does not stop a token from being a token.
    if (children.every(ts.isJSDoc)) {
      add(ts.getLeadingCommentRanges(source, node.getFullStart()));
      add(ts.getTrailingCommentRanges(source, node.getFullStart()));
    }
    for (const child of children) {
      visit(child);
    }
  };
  visit(ast);
  return ranges;
};

export const findTsExpectErrorComments = (
  file: string,
  source: string,
): TsExpectErrorFinding[] => {
  const ast = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const findings: TsExpectErrorFinding[] = [];
  for (const range of collectCommentRanges(source, ast)) {
    const text = source.slice(range.pos, range.end);
    if (!EXPECT_ERROR.test(text)) {
      continue;
    }
    const { line, character } = ast.getLineAndCharacterOfPosition(range.pos);
    findings.push({
      column: character + 1,
      file,
      line: line + 1,
      text: text.trim(),
    });
  }
  return findings;
};

export const scanLibraryTsExpectError = (
  root = LIBRARY_ROOT,
): TsExpectErrorFinding[] => {
  const files: string[] = [];
  for (const dir of SCAN_DIRS) {
    const folder = path.join(root, dir);
    if (existsSync(folder)) {
      walk(folder, files);
    }
  }
  const findings: TsExpectErrorFinding[] = [];
  for (const file of files) {
    findings.push(
      ...findTsExpectErrorComments(file, readFileSync(file, "utf8")),
    );
  }
  return findings;
};

const formatFinding = (finding: TsExpectErrorFinding) =>
  `${path.relative(ROOT, finding.file)}:${finding.line}:${finding.column} ${finding.text}. Type the missing field instead of silencing the checker.`;

const main = () => {
  const findings = scanLibraryTsExpectError();
  if (findings.length === 0) {
    process.stdout.write(
      `No ${EXPECT_ERROR_TOKEN} comments in shipped library source.\n`,
    );
    return;
  }
  for (const finding of findings) {
    process.stdout.write(`${formatFinding(finding)}\n`);
  }
  process.stdout.write(
    `\n${findings.length} ${EXPECT_ERROR_TOKEN} comment(s) in shipped library source.\n`,
  );
  process.exitCode = 1;
};

if (import.meta.main) {
  main();
}
