// Fails when docs UI reads `resolvedTheme` during render without waiting for
// the client. next-themes leaves that value undefined on the server, so a
// ternary that picks icons or copy hydrates to the wrong tree. #365 fixed the
// blog switcher by painting both icons and letting CSS hide one; remaining
// call sites gate on a mounted flag. Click handlers and effects may still
// read `resolvedTheme`.
//
//   node scripts/theme-hydration.ts

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const SCAN_ROOT = path.join(ROOT, "apps/docs");
const SKIP_DIRS = new Set([
  ".git",
  ".next",
  ".source",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
]);
const SOURCE_FILE = /\.tsx$/;
const HANDLER_NAME = /^(?:toggle|handle|on)[A-Z]/;

export interface ThemeHydrationFinding {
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
    if (SOURCE_FILE.test(entry.name)) {
      files.push(full);
    }
  }
};

const isResolvedTheme = (node: ts.Node): boolean =>
  ts.isIdentifier(node) && node.text === "resolvedTheme";

const isThemeComparison = (node: ts.Node): node is ts.BinaryExpression => {
  if (!ts.isBinaryExpression(node)) {
    return false;
  }
  const { kind } = node.operatorToken;
  if (
    kind !== ts.SyntaxKind.EqualsEqualsEqualsToken &&
    kind !== ts.SyntaxKind.ExclamationEqualsEqualsToken &&
    kind !== ts.SyntaxKind.EqualsEqualsToken &&
    kind !== ts.SyntaxKind.ExclamationEqualsToken
  ) {
    return false;
  }
  return isResolvedTheme(node.left) || isResolvedTheme(node.right);
};

const calleeName = (node: ts.CallExpression): string | undefined => {
  if (ts.isIdentifier(node.expression)) {
    return node.expression.text;
  }
  if (ts.isPropertyAccessExpression(node.expression)) {
    return node.expression.name.text;
  }
};

const isFunctionLike = (
  node: ts.Node,
): node is ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration =>
  ts.isArrowFunction(node) ||
  ts.isFunctionExpression(node) ||
  ts.isFunctionDeclaration(node);

const isInsideCallNamed = (node: ts.Node, names: ReadonlySet<string>) => {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (ts.isCallExpression(current)) {
      const name = calleeName(current);
      if (name && names.has(name)) {
        return true;
      }
    }
    current = current.parent;
  }
  return false;
};

const isInsideEventHandler = (node: ts.Node) => {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (isFunctionLike(current)) {
      const { parent } = current;
      if (
        ts.isJsxExpression(parent) ||
        (ts.isJsxAttribute(parent) &&
          ts.isIdentifier(parent.name) &&
          parent.name.text.startsWith("on"))
      ) {
        return true;
      }
      if (
        ts.isVariableDeclaration(parent) &&
        ts.isIdentifier(parent.name) &&
        HANDLER_NAME.test(parent.name.text)
      ) {
        return true;
      }
    }
    current = current.parent;
  }
  return false;
};

const mentionsMounted = (node: ts.Node): boolean => {
  if (ts.isIdentifier(node) && node.text === "mounted") {
    return true;
  }
  return node.getChildren().some(mentionsMounted);
};

const isMountedGated = (node: ts.BinaryExpression) => {
  let current: ts.Node = node;
  while (current.parent) {
    const { parent } = current;
    if (
      ts.isBinaryExpression(parent) &&
      parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
      mentionsMounted(parent.left)
    ) {
      return true;
    }
    if (
      ts.isParenthesizedExpression(parent) ||
      ts.isBinaryExpression(parent) ||
      ts.isConditionalExpression(parent)
    ) {
      current = parent;
      continue;
    }
    break;
  }
  return false;
};

const ALLOWED_CALLS = new Set(["setTheme", "useEffect", "useLayoutEffect"]);

export const findUngatedResolvedTheme = (
  file: string,
  source: string,
): ThemeHydrationFinding[] => {
  const ast = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const findings: ThemeHydrationFinding[] = [];

  const visit = (node: ts.Node) => {
    if (isThemeComparison(node)) {
      const allowed =
        isMountedGated(node) ||
        isInsideCallNamed(node, ALLOWED_CALLS) ||
        isInsideEventHandler(node);
      if (!allowed) {
        const { line, character } = ast.getLineAndCharacterOfPosition(
          node.getStart(ast),
        );
        findings.push({
          column: character + 1,
          file,
          line: line + 1,
          text: node.getText(ast),
        });
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(ast);
  return findings;
};

export const scanDocsThemeHydration = (
  root = SCAN_ROOT,
): ThemeHydrationFinding[] => {
  const files: string[] = [];
  walk(root, files);
  const findings: ThemeHydrationFinding[] = [];
  for (const file of files) {
    findings.push(
      ...findUngatedResolvedTheme(file, readFileSync(file, "utf8")),
    );
  }
  return findings;
};

const formatFinding = (finding: ThemeHydrationFinding) =>
  `${path.relative(ROOT, finding.file)}:${finding.line}:${finding.column} ungated ${finding.text}. Wait for mount, or paint both themes and hide one with CSS.`;

const main = () => {
  const findings = scanDocsThemeHydration();
  if (findings.length === 0) {
    process.stdout.write("No ungated resolvedTheme render comparisons.\n");
    return;
  }
  for (const finding of findings) {
    process.stdout.write(`${formatFinding(finding)}\n`);
  }
  process.stdout.write(
    `\n${findings.length} ungated resolvedTheme comparison(s). next-themes leaves resolvedTheme undefined on the server.\n`,
  );
  process.exitCode = 1;
};

if (import.meta.main) {
  main();
}
