// CI regression check for the shadcn registry output:
// 1. No workspace import specifiers may leak into served file content.
// 2. Every served item (components, blocks, libs, themes) must satisfy the
//    shadcn registry-item schema.
// 3. Every sibling import in served content must resolve to a file the same
//    item actually ships. header-1 and header-4 imported "./hero-grid.module.css"
//    for months while the registry folded every .css into the `css` field and
//    shipped neither, so both blocks failed to build the moment anyone
//    installed them.
// 4. Every SmoothUI-only colour token an item reads must be declared by the
//    tokens item, and the item must depend on it. Otherwise the token resolves
//    to nothing in the installer's project.
import { registryItemSchema } from "shadcn/schema";
import {
  getAllPackageNames,
  getDualPrimitivePackageNames,
  getPackage,
} from "../lib/package";
import { getSkill, SKILL_ITEM_NAME } from "../lib/registry-skill";
import { UI_SDK_REGISTRY_STYLE } from "../lib/registry-style";
import { getAllThemeNames, getTheme } from "../lib/registry-themes";
import {
  collectUsedTokens,
  DECLARED_TOKENS,
  getTokensItem,
  TOKENS_ITEM_NAME,
} from "../lib/registry-tokens";

// Match workspace specifiers only inside import/export/require statements so
// doc comments mentioning package names don't trip the check.
const LEAK_REGEX =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*)["'](?:@repo\/|@smoothui\/data|(?:\.\.\/){2,})/;

// Only module imports of the adapter, not comments that mention the package.
const UI_SDK_IMPORT_REGEX =
  /(?:(?:from|import)\s*|import\s*\(\s*|require\s*\(\s*)["'`]@ui-sdk\/react(?:\/[^"'`]*)?["'`]/;

// Sibling imports only ("./x"). Parent-relative ones are either rewritten to an
// alias or already caught as a leak by LEAK_REGEX.
const SIBLING_IMPORT_REGEX =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*)["'](\.\/[^"']+)["']/g;

const SIBLING_PREFIX_REGEX = /^\.\//;

// A TS sibling import may omit its extension or point at a directory barrel.
const resolutionCandidates = (specifier: string): string[] => {
  const base = specifier.replace(SIBLING_PREFIX_REGEX, "");
  return [
    base,
    ...[".ts", ".tsx", ".js", ".jsx"].flatMap((ext) => [
      `${base}${ext}`,
      `${base}/index${ext}`,
    ]),
  ];
};

// Raw `var(--color-x)` reads in shipped content. Anything that is not a stock
// shadcn token has to be declared by the tokens item, or it resolves to nothing
// in the installer's project.
const COLOR_VAR_REGEX = /var\(\s*--color-([a-z0-9-]+)\s*[,)]/g;

// Defined by `shadcn init` in every project, so they need no help from us.
const SHADCN_TOKENS = new Set([
  "accent",
  "accent-foreground",
  "background",
  "border",
  "card",
  "card-foreground",
  "destructive",
  "destructive-foreground",
  "foreground",
  "input",
  "muted",
  "muted-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "ring",
  "secondary",
  "secondary-foreground",
  ...[1, 2, 3, 4, 5].map((n) => `chart-${n}`),
  ...[
    "",
    "-foreground",
    "-primary",
    "-primary-foreground",
    "-accent",
    "-accent-foreground",
    "-border",
    "-ring",
  ].map((suffix) => `sidebar${suffix}`),
  // Tailwind's own palette and keywords, not design tokens.
  "white",
  "black",
  "transparent",
  "current",
]);

const declared = new Set(DECLARED_TOKENS);

const names = await getAllPackageNames();
let leaks = 0;
let schemaErrors = 0;
let unresolved = 0;
let undeclaredTokens = 0;
let missingTokenDeps = 0;

const validateSchema = (name: string, item: unknown) => {
  const result = registryItemSchema.safeParse(item);
  if (!result.success) {
    schemaErrors++;
    console.log(`SCHEMA ${name}: ${result.error.message}`);
  }
};

const checkSiblingImports = (
  name: string,
  item: { files?: Array<{ content?: string; path: string }> },
) => {
  const shipped = new Set((item.files ?? []).map((file) => file.path));

  for (const file of item.files ?? []) {
    const lines = (file.content ?? "").split("\n");
    for (const [i, line] of lines.entries()) {
      if (LEAK_REGEX.test(line)) {
        leaks++;
        console.log(`LEAK ${name} ${file.path}:${i + 1} ${line.trim()}`);
      }

      for (const [, specifier] of line.matchAll(SIBLING_IMPORT_REGEX)) {
        if (
          !resolutionCandidates(specifier).some((candidate) =>
            shipped.has(candidate),
          )
        ) {
          unresolved++;
          console.log(
            `UNRESOLVED ${name} ${file.path}:${i + 1} imports ${specifier}, which the item does not ship`,
          );
        }
      }

      for (const [, token] of line.matchAll(COLOR_VAR_REGEX)) {
        if (!(SHADCN_TOKENS.has(token) || declared.has(token))) {
          undeclaredTokens++;
          console.log(
            `UNDECLARED-TOKEN ${name} ${file.path}:${i + 1} reads --color-${token}, which neither shadcn nor the tokens item defines`,
          );
        }
      }
    }
  }
};

const resolvedByName = await Promise.all(
  names.map(async (name) => {
    const [item, radixItem, uiSdkItem] = await Promise.all([
      getPackage(name),
      getPackage(name, "radix-nova"),
      getPackage(name, UI_SDK_REGISTRY_STYLE),
    ]);
    return { item, name, radixItem, uiSdkItem };
  }),
);

let uiSdkChecked = 0;
let uiSdkErrors = 0;

for (const { item, name, radixItem, uiSdkItem } of resolvedByName) {
  // Empty items (no files, no css) are skipped by the registry index route,
  // so they don't need to validate.
  const isServed =
    (item.files?.length ?? 0) > 0 || Object.keys(item.css ?? {}).length > 0;
  if (isServed) {
    validateSchema(name, item);
  }

  checkSiblingImports(name, item);

  const defaultContent = (item.files ?? [])
    .map((file) => file.content)
    .join("\n");
  const radixContent = (radixItem.files ?? [])
    .map((file) => file.content)
    .join("\n");
  if (radixContent !== defaultContent) {
    checkSiblingImports(`${name}@radix-nova`, radixItem);
  }

  const tokensDep = `/${TOKENS_ITEM_NAME}.json`;
  const uiSdkContent = (uiSdkItem.files ?? [])
    .map((file) => file.content)
    .join("\n");
  if (uiSdkContent !== defaultContent) {
    uiSdkChecked++;
    validateSchema(`${name}@${UI_SDK_REGISTRY_STYLE}`, uiSdkItem);
    checkSiblingImports(`${name}@${UI_SDK_REGISTRY_STYLE}`, uiSdkItem);

    const uiSdkDependsOnTokens = (uiSdkItem.registryDependencies ?? []).some(
      (dep) => dep.endsWith(tokensDep),
    );
    if (collectUsedTokens(uiSdkContent).length > 0 && !uiSdkDependsOnTokens) {
      missingTokenDeps++;
      console.log(
        `MISSING-TOKENS-DEP ${name}@${UI_SDK_REGISTRY_STYLE} uses SmoothUI tokens but does not depend on ${TOKENS_ITEM_NAME}.json`,
      );
    }

    const uiSdkDeps = new Set(uiSdkItem.dependencies ?? []);
    if (
      [...uiSdkDeps].some(
        (dep) =>
          dep.startsWith("@base-ui/") ||
          dep === "radix-ui" ||
          dep.startsWith("@radix-ui/"),
      )
    ) {
      uiSdkErrors++;
      console.log(
        `UI-SDK-DEPS ${name}@${UI_SDK_REGISTRY_STYLE}: UI SDK twin must not list @base-ui/* or radix-ui / @radix-ui/*`,
      );
    }
    if (
      UI_SDK_IMPORT_REGEX.test(uiSdkContent) &&
      ![...uiSdkDeps].some((dep) => dep.startsWith("@ui-sdk/react"))
    ) {
      uiSdkErrors++;
      console.log(
        `UI-SDK-DEPS ${name}@${UI_SDK_REGISTRY_STYLE}: UI SDK twin imports @ui-sdk/react but does not declare it`,
      );
    }
  }

  const allContent = defaultContent;
  const dependsOnTokens = (item.registryDependencies ?? []).some((dep) =>
    dep.endsWith(tokensDep),
  );

  if (collectUsedTokens(allContent).length > 0 && !dependsOnTokens) {
    missingTokenDeps++;
    console.log(
      `MISSING-TOKENS-DEP ${name} uses SmoothUI tokens but does not depend on ${TOKENS_ITEM_NAME}.json`,
    );
  }
}

validateSchema(TOKENS_ITEM_NAME, getTokensItem());

const themeNames = getAllThemeNames();
for (const themeName of themeNames) {
  validateSchema(themeName, getTheme(themeName));
}

validateSchema(SKILL_ITEM_NAME, await getSkill());

// Dual-style smoke: every owned primitive that ships Base and Radix twins
// must serve distinct payloads with matching deps. The set is discovered from
// `*.base.tsx` + `*.radix.tsx` on disk so a new twin is covered without a
// second list edit. The names below already burned us; discovery dropping one
// of them means the walker is wrong, not that the class shrank.
const HISTORICAL_DUAL_INSTANCES = [
  "smoothui/components/checkbox",
  "smoothui/components/dialog",
  "smoothui/components/dropdown-menu",
  "smoothui/components/radio-group",
  "smoothui/components/slider",
  "smoothui/components/smooth-button",
  "smoothui/components/tabs",
  "smoothui/components/toggle",
  "smoothui/components/toggle-group",
] as const;

let dualStyleErrors = 0;
const dualNames = await getDualPrimitivePackageNames();

if (dualNames.length === 0) {
  dualStyleErrors++;
  console.log(
    "DUAL-EMPTY: no dual primitives discovered from *.base.tsx + *.radix.tsx",
  );
}

for (const name of HISTORICAL_DUAL_INSTANCES) {
  if (!dualNames.includes(name)) {
    dualStyleErrors++;
    console.log(
      `DUAL-MISSING ${name}: discovery dropped a known dual primitive`,
    );
  }
}

const validDualNames = dualNames.filter((name) => {
  if (!names.includes(name)) {
    dualStyleErrors++;
    console.log(`DUAL-MISSING ${name} is not in the package catalogue`);
    return false;
  }
  return true;
});

const dualPayloads = await Promise.all(
  validDualNames.map(async (name) => {
    const [baseItem, radixItem, plainItem] = await Promise.all([
      getPackage(name, "base-nova"),
      getPackage(name, "radix-nova"),
      getPackage(name, null),
    ]);
    return { baseItem, name, plainItem, radixItem };
  }),
);

for (const { baseItem, name, plainItem, radixItem } of dualPayloads) {
  const baseContent = (baseItem.files ?? [])
    .map((file) => file.content ?? "")
    .join("\n");
  const radixContent = (radixItem.files ?? [])
    .map((file) => file.content ?? "")
    .join("\n");
  const plainContent = (plainItem.files ?? [])
    .map((file) => file.content ?? "")
    .join("\n");

  // Payload identity: plain /r must match Base; Radix must differ when twins exist.
  if (plainContent !== baseContent) {
    dualStyleErrors++;
    console.log(
      `DUAL-DEFAULT ${name}: plain /r payload must match base-nova (product default)`,
    );
  }

  if (baseContent === radixContent) {
    dualStyleErrors++;
    console.log(
      `DUAL-IDENTICAL ${name}: base-nova and radix-nova payloads must differ`,
    );
  }

  const baseDeps = new Set(baseItem.dependencies ?? []);
  const radixDeps = new Set(radixItem.dependencies ?? []);

  if (
    baseDeps.has("radix-ui") ||
    [...baseDeps].some((d) => d.startsWith("@radix-ui/"))
  ) {
    dualStyleErrors++;
    console.log(
      `DUAL-BASE-DEPS ${name}: Base twin must not list radix-ui / @radix-ui/*`,
    );
  }

  if (
    baseDeps.has("@base-ui/react") === false &&
    baseContent.includes("@base-ui/react")
  ) {
    // Content imports Base but deps omitted — still a problem for installers.
    dualStyleErrors++;
    console.log(
      `DUAL-BASE-DEPS ${name}: Base twin imports @base-ui/react but does not declare it`,
    );
  }

  if (
    !(
      radixDeps.has("radix-ui") ||
      [...radixDeps].some((d) => d.startsWith("@radix-ui/"))
    ) &&
    (radixContent.includes("radix-ui") || radixContent.includes("@radix-ui/"))
  ) {
    dualStyleErrors++;
    console.log(
      `DUAL-RADIX-DEPS ${name}: Radix twin imports radix but does not declare it`,
    );
  }

  validateSchema(`${name}@base-nova`, baseItem);
  validateSchema(`${name}@radix-nova`, radixItem);
}

if (uiSdkChecked === 0) {
  uiSdkErrors++;
  console.log(
    `UI-SDK-EMPTY: no distinct ${UI_SDK_REGISTRY_STYLE} payloads discovered`,
  );
}

console.log(
  `Items: ${names.length} packages (${uiSdkChecked} ui-sdk) + ${themeNames.length} themes + tokens + skill, leaks: ${leaks}, schema errors: ${schemaErrors}, unresolved sibling imports: ${unresolved}, undeclared tokens: ${undeclaredTokens}, missing token deps: ${missingTokenDeps}, dual-style errors: ${dualStyleErrors}, ui-sdk errors: ${uiSdkErrors}`,
);
process.exit(
  leaks ||
    schemaErrors ||
    unresolved ||
    undeclaredTokens ||
    missingTokenDeps ||
    dualStyleErrors ||
    uiSdkErrors
    ? 1
    : 0,
);
