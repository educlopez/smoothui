import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const docs = fileURLToPath(new URL("../", import.meta.url));
const root = resolve(docs, "../../packages/smoothui");
// Charts are catalogue components in their own section; index them too so the
// technology pages and filters keep listing them.
const pages = ["components", "charts"].flatMap(
  (section) =>
    (
      JSON.parse(
        readFileSync(join(docs, `content/docs/${section}/meta.json`), "utf8"),
      ) as { pages: string[] }
    ).pages,
);
const shader =
  /\b(?:useLightStage|createShader|ShaderMaterial|RawShaderMaterial|gl_FragColor|shaderMaterial|WebGLRenderer)\b/;
const drawable =
  /\b(?:useDrawableStage|attachDrawableSource|drawElementImage)\b/;
const extensions = [".tsx", ".ts", "/index.tsx", "/index.ts"];
const index: Record<string, string[]> = {};

for (const slug of pages
  .filter((page) => page !== "index" && !page.startsWith("---"))
  .sort((a, b) => a.localeCompare(b, "en"))) {
  const tags = new Set<string>();
  const seen = new Set<string>();
  function scan(file: string) {
    if (seen.has(file)) {
      return;
    }
    seen.add(file);
    const code = readFileSync(file, "utf8");
    const source = ts.createSourceFile(
      file,
      code,
      ts.ScriptTarget.Latest,
      false,
    );
    if (shader.test(code)) {
      tags.add("shaders");
    }
    if (drawable.test(code)) {
      tags.add("html-in-canvas");
    }
    for (const node of source.statements) {
      if (
        !(
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier)
        ) ||
        node.importClause?.isTypeOnly
      ) {
        continue;
      }
      const from = node.moduleSpecifier.text;
      if (from === "gsap" || from.startsWith("gsap/")) {
        tags.add("gsap");
      }
      if (
        from === "motion/react" ||
        from === "framer-motion" ||
        from === "motion"
      ) {
        const bindings = node.importClause?.namedBindings;
        // Respecting reduced motion alone does not make an effect Motion-driven.
        if (
          !(bindings && ts.isNamedImports(bindings)) ||
          bindings.elements.some(
            (el) =>
              !el.isTypeOnly &&
              (el.propertyName ?? el.name).text !== "useReducedMotion",
          )
        ) {
          tags.add("motion");
        }
      }
      if (from.startsWith(".")) {
        const target = resolve(dirname(file), from);
        const dep = extensions
          .map((ext) => target + ext)
          .find((path) => existsSync(path));
        if (dep) {
          scan(dep);
        }
      }
    }
  }
  scan(join(root, "components", slug, "index.tsx"));
  index[slug] = Array.from(tags).sort((a, b) => a.localeCompare(b, "en"));
}
const target = join(docs, "lib/generated/component-technologies.json");
const output = `${JSON.stringify(index, null, 2)}\n`;
if (!existsSync(target) || readFileSync(target, "utf8") !== output) {
  writeFileSync(target, output);
}
