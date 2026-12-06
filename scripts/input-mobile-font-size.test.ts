import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

const SCAN_ROOTS = [
  "packages/smoothui/components",
  "packages/smoothui/blocks",
  "packages/smoothui/templates",
  "apps/docs/components",
  "apps/docs/app",
] as const;

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/** Matches unprefixed font sizes below 16px that trigger iOS Safari auto-zoom. */
const SMALL_UNPREFIXED_TEXT_RE =
  /(?:^|[\s"'`])text-(?:xs|sm|\[(?:1[0-5]|[0-9])px\]|\[0?\.\d+rem\])(?=$|[\s"'`])/;

const RESPONSIVE_TEXT_RE = /(?:^|[\s"'`])(?:sm|md|lg|xl):text-/;
const BASE_OR_LARGER_TEXT_RE =
  /(?:^|[\s"'`])text-(?:base|lg|xl|[2-9]xl|\[(?:1[6-9]|[2-9]\d)px\])(?=$|[\s"'`])/;

const PRIMITIVE_INPUT_TAG_RE = /Primitive\.Input$/;

function collectTsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === "__tests__" ||
      entry.name === ".next" ||
      entry.name === "dist"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsxFiles(full, out);
    } else if (
      entry.name.endsWith(".tsx") &&
      !entry.name.endsWith(".test.tsx")
    ) {
      out.push(path.relative(REPO_ROOT, full));
    }
  }
  return out;
}

function collectStringConstants(sf: ts.SourceFile): Map<string, string> {
  const constants = new Map<string, string>();
  const visit = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      (ts.isStringLiteral(node.initializer) ||
        ts.isNoSubstitutionTemplateLiteral(node.initializer))
    ) {
      constants.set(node.name.text, node.initializer.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return constants;
}

function resolveClassTokens(
  expr: ts.Node,
  constants: Map<string, string>
): string[] {
  const tokens: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      tokens.push(node.text);
      return;
    }
    if (ts.isIdentifier(node)) {
      const resolved = constants.get(node.text);
      if (resolved) {
        tokens.push(resolved);
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(expr);
  return tokens;
}

export function findSub16pxTextInputs(
  source: string,
  filePath = "test.tsx"
): string[] {
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const constants = collectStringConstants(sf);
  const violations: string[] = [];

  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sf);
      const isTextControl =
        tag === "input" ||
        tag === "textarea" ||
        PRIMITIVE_INPUT_TAG_RE.test(tag);

      if (isTextControl) {
        let inputType = "";
        let classAttr: ts.JsxAttribute | undefined;

        for (const prop of node.attributes.properties) {
          if (!ts.isJsxAttribute(prop)) {
            continue;
          }
          const attrName = prop.name.getText(sf);
          if (attrName === "type" && prop.initializer) {
            if (ts.isStringLiteral(prop.initializer)) {
              inputType = prop.initializer.text;
            } else if (
              ts.isJsxExpression(prop.initializer) &&
              prop.initializer.expression &&
              ts.isStringLiteral(prop.initializer.expression)
            ) {
              inputType = prop.initializer.expression.text;
            }
          }
          if (attrName === "className") {
            classAttr = prop;
          }
        }

        if (
          !(tag === "input" && NON_TEXT_INPUT_TYPES.has(inputType)) &&
          classAttr?.initializer
        ) {
          const joined = resolveClassTokens(
            classAttr.initializer,
            constants
          ).join(" ");
          const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
          if (SMALL_UNPREFIXED_TEXT_RE.test(joined)) {
            violations.push(
              `line ${line + 1}: <${tag}> uses a sub-16px mobile font size (use "text-base md:text-sm" to prevent iOS Safari focus zoom)`
            );
          } else if (
            RESPONSIVE_TEXT_RE.test(joined) &&
            !BASE_OR_LARGER_TEXT_RE.test(joined)
          ) {
            violations.push(
              `line ${line + 1}: <${tag}> sets a responsive text size without base "text-base"`
            );
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return violations;
}

describe("mobile text input font size (>= 16px on mobile)", () => {
  it("flags sub-16px text inputs and allows text-base md:text-sm or non-text inputs", () => {
    expect(
      findSub16pxTextInputs('<input type="text" className="px-2 text-sm" />')
    ).toHaveLength(1);
    expect(
      findSub16pxTextInputs('<input type="search" className="text-[13px]" />')
    ).toHaveLength(1);
    expect(
      findSub16pxTextInputs('<textarea className={cn("text-xs")} />')
    ).toHaveLength(1);
    expect(
      findSub16pxTextInputs(
        '<ToolbarPrimitive.Input className={cn("px-2 text-sm")} />'
      )
    ).toHaveLength(1);
    expect(
      findSub16pxTextInputs(
        '<input type="text" className="px-2 text-base md:text-sm" />'
      )
    ).toEqual([]);
    expect(
      findSub16pxTextInputs('<input type="checkbox" className="text-xs" />')
    ).toEqual([]);
  });

  it("enforces >= 16px base font size on all text inputs and textareas", () => {
    const violations: string[] = [];

    for (const root of SCAN_ROOTS) {
      const files = collectTsxFiles(path.join(REPO_ROOT, root));
      for (const file of files) {
        const source = readFileSync(path.join(REPO_ROOT, file), "utf8");
        for (const issue of findSub16pxTextInputs(source, file)) {
          violations.push(`${file}:${issue}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
