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

interface ThemeAlias {
  name: string;
  scope: ts.Node;
}

const enclosingScope = (node: ts.Node): ts.Node => {
  let current = node.parent;
  while (current.parent && !isFunctionLike(current)) {
    current = current.parent;
  }
  return current;
};

/** Local names for the value: `const { resolvedTheme: theme } = useTheme()`. */
const themeAliases = (ast: ts.SourceFile) => {
  const aliases: ThemeAlias[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isBindingElement(node) &&
      node.propertyName &&
      ts.isIdentifier(node.propertyName) &&
      node.propertyName.text === "resolvedTheme" &&
      ts.isIdentifier(node.name)
    ) {
      aliases.push({ name: node.name.text, scope: enclosingScope(node) });
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return aliases;
};

const isWithin = (node: ts.Node, scope: ts.Node) => {
  let current: ts.Node | undefined = node;
  while (current && current !== scope) {
    current = current.parent;
  }
  return current === scope;
};

const isResolvedTheme = (
  node: ts.Node,
  aliases: readonly ThemeAlias[],
): boolean => {
  if (ts.isPropertyAccessExpression(node)) {
    return node.name.text === "resolvedTheme";
  }
  return (
    ts.isIdentifier(node) &&
    (node.text === "resolvedTheme" ||
      aliases.some(
        ({ name, scope }) => name === node.text && isWithin(node, scope),
      ))
  );
};

const isThemeComparison = (
  node: ts.Node,
  aliases: readonly ThemeAlias[],
): node is ts.BinaryExpression => {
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
  return (
    isResolvedTheme(node.left, aliases) || isResolvedTheme(node.right, aliases)
  );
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

const ALLOWED_CALLS = new Set(["setTheme", "useEffect", "useLayoutEffect"]);

const isHandlerAttribute = (node: ts.Node) =>
  ts.isJsxAttribute(node) &&
  ts.isIdentifier(node.name) &&
  node.name.text.startsWith("on");

const someNode = (
  ast: ts.SourceFile,
  matches: (node: ts.Node) => boolean,
): boolean => {
  const visit = (node: ts.Node): boolean =>
    matches(node) || (ts.forEachChild(node, visit) ?? false);
  return visit(ast);
};

/** `onClick={name}` */
const isPassedAsHandler = (name: string, ast: ts.SourceFile) =>
  someNode(
    ast,
    (node) =>
      ts.isIdentifier(node) &&
      node.text === name &&
      ts.isJsxExpression(node.parent) &&
      isHandlerAttribute(node.parent.parent),
  );

/**
 * True when some call to `name` runs while rendering. `visiting` holds the
 * functions being resolved, so handlers that call each other terminate.
 */
const isCalledInRender = (
  name: string,
  ast: ts.SourceFile,
  visiting: ReadonlySet<string>,
): boolean =>
  someNode(
    ast,
    (node) =>
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === name &&
      !isInsideCallNamed(node, ALLOWED_CALLS) &&
      !isInsideEventHandler(node, new Set([...visiting, name])),
  );

const isInsideEventHandler = (
  node: ts.Node,
  visiting: ReadonlySet<string> = new Set(),
): boolean => {
  const ast = node.getSourceFile();
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (isFunctionLike(current)) {
      const { parent } = current;
      // Only on* attributes run later. Render props and children do not.
      if (ts.isJsxExpression(parent) && isHandlerAttribute(parent.parent)) {
        return true;
      }
      if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
        const name = parent.name.text;
        if (
          visiting.has(name) ||
          ((HANDLER_NAME.test(name) || isPassedAsHandler(name, ast)) &&
            !isCalledInRender(name, ast, visiting))
        ) {
          return true;
        }
      }
    }
    current = current.parent;
  }
  return false;
};

/** Whether `node` being `value` proves that the component has mounted. */
const provesMounted = (node: ts.Expression, value: boolean): boolean => {
  if (ts.isParenthesizedExpression(node)) {
    return provesMounted(node.expression, value);
  }
  if (ts.isIdentifier(node)) {
    return value && node.text === "mounted";
  }
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.ExclamationToken
  ) {
    return provesMounted(node.operand, !value);
  }
  if (ts.isBinaryExpression(node)) {
    const { kind } = node.operatorToken;
    const and = kind === ts.SyntaxKind.AmpersandAmpersandToken;
    if (!(and || kind === ts.SyntaxKind.BarBarToken)) {
      return false;
    }
    const left = provesMounted(node.left, value);
    const right = provesMounted(node.right, value);
    return and === value ? left || right : left && right;
  }
  return false;
};

const leaves = (statement: ts.Statement): boolean =>
  ts.isReturnStatement(statement) ||
  ts.isThrowStatement(statement) ||
  (ts.isBlock(statement) && statement.statements.some(leaves));

/** `if (!mounted) return null;` earlier in the same block. */
const followsMountedReturn = (node: ts.Node, block: ts.Block) => {
  for (const statement of block.statements) {
    if (statement === node) {
      return false;
    }
    if (
      ts.isIfStatement(statement) &&
      leaves(statement.thenStatement) &&
      provesMounted(statement.expression, false)
    ) {
      return true;
    }
  }
  return false;
};

const isMountedGated = (node: ts.Node) => {
  let current: ts.Node = node;
  while (current.parent) {
    const { parent } = current;
    if (ts.isBinaryExpression(parent) && parent.right === current) {
      const { kind } = parent.operatorToken;
      if (
        (kind === ts.SyntaxKind.AmpersandAmpersandToken &&
          provesMounted(parent.left, true)) ||
        (kind === ts.SyntaxKind.BarBarToken &&
          provesMounted(parent.left, false))
      ) {
        return true;
      }
    }
    if (
      ts.isConditionalExpression(parent) &&
      ((parent.whenTrue === current && provesMounted(parent.condition, true)) ||
        (parent.whenFalse === current &&
          provesMounted(parent.condition, false)))
    ) {
      return true;
    }
    if (
      ts.isIfStatement(parent) &&
      ((parent.thenStatement === current &&
        provesMounted(parent.expression, true)) ||
        (parent.elseStatement === current &&
          provesMounted(parent.expression, false)))
    ) {
      return true;
    }
    // A declaration is hoisted, so it can run before the guards around it.
    if (ts.isFunctionDeclaration(current)) {
      return false;
    }
    if (ts.isBlock(parent) && followsMountedReturn(current, parent)) {
      return true;
    }
    current = parent;
  }
  return false;
};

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
  const aliases = themeAliases(ast);

  const visit = (node: ts.Node) => {
    if (isThemeComparison(node, aliases)) {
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
