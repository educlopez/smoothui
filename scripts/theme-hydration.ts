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
  ".install-check",
  ".next",
  ".radix-nova-install-check",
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

const EFFECTS = new Set(["useEffect", "useLayoutEffect"]);

/** Inside `setTheme(...)` or an effect callback, which never run in render. */
const isDeferred = (node: ts.Node) => {
  let current = node;
  let callback: ts.Node | undefined;
  while (current.parent) {
    const { parent } = current;
    if (isFunctionLike(current)) {
      callback = current;
    }
    if (ts.isCallExpression(parent)) {
      const name = calleeName(parent);
      if (name === "setTheme") {
        return true;
      }
      // Dependencies are evaluated while rendering. Only the callback waits,
      // and a function listed as a dependency, which is created but not run.
      if (
        name &&
        EFFECTS.has(name) &&
        ((current === parent.arguments[0] && !ts.isCallExpression(current)) ||
          (ts.isArrayLiteralExpression(current) &&
            callback?.parent === current))
      ) {
        return true;
      }
    }
    current = parent;
  }
  return false;
};

const isHandlerAttribute = (node: ts.Node) =>
  ts.isJsxAttribute(node) &&
  ts.isIdentifier(node.name) &&
  node.name.text.startsWith("on");

const checkers = new WeakMap<ts.SourceFile, ts.TypeChecker>();
/** TypeScript's own scoping for one file, without loading anything else. */
const checkerFor = (ast: ts.SourceFile) => {
  const known = checkers.get(ast);
  if (known) {
    return known;
  }
  const host: ts.CompilerHost = {
    fileExists: (name) => name === ast.fileName,
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => "",
    getDefaultLibFileName: () => "lib.d.ts",
    getNewLine: () => "\n",
    getSourceFile: (name) => (name === ast.fileName ? ast : undefined),
    readFile: () => undefined,
    useCaseSensitiveFileNames: () => true,
    writeFile: () => undefined,
  };
  const checker = ts
    .createProgram({
      host,
      options: { jsx: ts.JsxEmit.Preserve, noLib: true, noResolve: true },
      rootNames: [ast.fileName],
    })
    .getTypeChecker();
  checkers.set(ast, checker);
  return checker;
};

const verdicts = new WeakMap<ts.Node, boolean>();
/** Functions whose own answer is still being worked out further up. */
const assumed = new Set<ts.Node>();
/** Answers that hold only if everything in `assumed` turns out safe. */
const provisional = new Set<ts.Node>();
/**
 * Works out once whether a function is safe. One that is reached again while
 * still in progress counts as safe, so cycles end. An unsafe answer is final;
 * a safe one is only kept when it leaned on nothing unfinished.
 */
const settle = (
  declaration: ts.Node,
  visiting: ReadonlySet<ts.Node>,
  work: (seen: ReadonlySet<ts.Node>) => boolean,
): boolean => {
  const known = verdicts.get(declaration);
  if (known !== undefined) {
    return known;
  }
  if (visiting.has(declaration)) {
    assumed.add(declaration);
    return true;
  }
  if (provisional.has(declaration)) {
    return true;
  }
  const safe = work(new Set([...visiting, declaration]));
  assumed.delete(declaration);
  if (!safe || assumed.size === 0) {
    verdicts.set(declaration, safe);
    provisional.clear();
  } else {
    provisional.add(declaration);
  }
  return safe;
};

const usesByDeclaration = new WeakMap<ts.Node, ts.Identifier[]>();
/** Every use of a declared name, leaving out other bindings that share it. */
const usesOf = (
  declaration: ts.FunctionDeclaration | ts.VariableDeclaration,
): ts.Identifier[] => {
  const { name } = declaration;
  if (!(name && ts.isIdentifier(name))) {
    return [];
  }
  const known = usesByDeclaration.get(declaration);
  if (known) {
    return known;
  }
  const ast = declaration.getSourceFile();
  const checker = checkerFor(ast);
  const symbol = checker.getSymbolAtLocation(name);
  const uses: ts.Identifier[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node) && node !== name && node.text === name.text) {
      const found = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      if (found && found === symbol) {
        uses.push(node);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  usesByDeclaration.set(declaration, uses);
  return uses;
};

/** Other files can render it, and this check only sees one file. */
const isExported = (declaration: ts.FunctionDeclaration) =>
  (declaration.modifiers ?? []).some(
    ({ kind }) => kind === ts.SyntaxKind.ExportKeyword,
  ) ||
  declaration
    .getSourceFile()
    .statements.some(
      (statement) =>
        ts.isExportDeclaration(statement) &&
        statement.exportClause !== undefined &&
        ts.isNamedExports(statement.exportClause) &&
        statement.exportClause.elements.some(
          (each) =>
            (each.propertyName ?? each.name).text === declaration.name?.text,
        ),
    );

/** `onClick={name}` */
const isPassedAsHandler = (use: ts.Identifier) =>
  ts.isJsxExpression(use.parent) && isHandlerAttribute(use.parent.parent);

/**
 * True when this use can run the function while rendering: a direct call, or
 * handing it to a component as a child or as a prop that is not a handler.
 * `visiting` holds the functions being resolved, so handlers that call each
 * other terminate.
 */
const runsInRender = (
  use: ts.Identifier,
  visiting: ReadonlySet<ts.Node>,
): boolean => {
  const { parent } = use;
  if (isMountedGated(use, visiting)) {
    return false;
  }
  if (ts.isJsxExpression(parent)) {
    const attribute = parent.parent;
    return !(
      isHandlerAttribute(attribute) ||
      (ts.isJsxAttribute(attribute) &&
        ts.isIdentifier(attribute.name) &&
        HANDLER_NAME.test(attribute.name.text))
    );
  }
  return (
    ts.isCallExpression(parent) &&
    parent.expression === use &&
    !isDeferred(parent) &&
    !isInsideEventHandler(parent, visiting)
  );
};

const isInsideEventHandler = (
  node: ts.Node,
  visiting: ReadonlySet<ts.Node> = new Set(),
): boolean => {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (isFunctionLike(current)) {
      const { parent } = current;
      // Only on* attributes run later. Render props and children do not.
      if (ts.isJsxExpression(parent) && isHandlerAttribute(parent.parent)) {
        return true;
      }
      if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
        const { name } = parent;
        const safe = settle(parent, visiting, (seen) => {
          const uses = usesOf(parent);
          return (
            (HANDLER_NAME.test(name.text) || uses.some(isPassedAsHandler)) &&
            !uses.some((use) => runsInRender(use, seen))
          );
        });
        if (safe) {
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

const isMountedGated = (
  node: ts.Node,
  visiting: ReadonlySet<ts.Node> = new Set(),
): boolean => {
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
    // What counts is that every use of it comes after one.
    if (ts.isFunctionDeclaration(current)) {
      const helper = current;
      return settle(helper, visiting, (seen) => {
        const uses = usesOf(helper).filter((use) => !isWithin(use, helper));
        return (
          !isExported(helper) &&
          uses.length > 0 &&
          uses.every(
            (use) =>
              isMountedGated(use, seen) ||
              isDeferred(use) ||
              isInsideEventHandler(use, seen),
          )
        );
      });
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
        isMountedGated(node) || isDeferred(node) || isInsideEventHandler(node);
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
