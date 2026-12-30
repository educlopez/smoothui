import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import postcss, { type AtRule } from "postcss";
import postcssNested from "postcss-nested";
import { cache } from "react";
import type { RegistryItem } from "shadcn/schema";
import {
  isDualPrimitivePackage,
  isUiSdkStyle,
  type RegistryPrimitiveStyle,
  registryDependencyUrl,
  resolvePrimitiveStyle,
  twinFileName,
  UI_SDK_REGISTRY_STYLE,
} from "./registry-style";
import { collectUsedTokens, TOKENS_ITEM_NAME } from "./registry-tokens";

// Regex patterns for detecting imports (hoisted for performance)
const SHADCN_IMPORT_REGEX = /@\/components\/ui\/([a-z-]+)/g;
const RELATIVE_IMPORT_REGEX = /from\s+["']\.\.\/([a-z-]+)["']/g;
const SMOOTHUI_IMPORT_REGEX =
  /@\/components\/smoothui\/(lib\/[a-z0-9-]+|[a-z0-9-]+)/g;
const SIBLING_FROM_REGEX = /from\s+["']\.\/([a-z0-9-]+)["']/g;
const TS_EXTENSION_REGEX = /\.ts$/;
const SMOOTHUI_DATA_IMPORT_REGEX = /@\/lib\/smoothui-data/;

// Workspace import specifiers must be rewritten to the paths where the
// registry installs files in user projects — raw @repo/* or @smoothui/*
// specifiers don't resolve outside this monorepo.
const WORKSPACE_IMPORT_REWRITES: ReadonlyArray<readonly [RegExp, string]> = [
  // The installer's public folder belongs to their app. Prefix only owned
  // media literals, leaving the docs free to load them from the same origin.
  [/(["'`])\/examples\//g, "$1https://smoothui.dev/examples/"],
  [/@repo\/smoothui-utils(?:\/cn)?/g, "@/lib/utils"],
  [/@repo\/shadcn-ui\/lib\/utils/g, "@/lib/utils"],
  [/@repo\/shadcn-ui\/components\/ui\//g, "@/components/ui/"],
  [/@repo\/smoothui\/components\//g, "@/components/smoothui/"],
  [/from\s+["']\.\.\/([a-z0-9-]+)\/\1\.ui-sdk["']/g, 'from "../$1"'],
  // Owned SmoothUI packages (`@repo/avatar`, `@repo/dialog`, …) install under
  // components/smoothui/<slug>. Exclude utils / shadcn / the smoothui barrel.
  [
    /@repo\/(?!smoothui-utils|shadcn-ui|typescript-config|smoothui(?:\/|$))([a-z0-9-]+)/g,
    "@/components/smoothui/$1",
  ],
  [/@smoothui\/data/g, "@/lib/smoothui-data"],
  // Components import shared animation constants via "../../lib/animation";
  // the registry installs that file at components/smoothui/lib/animation.ts.
  [/(?:\.\.\/)+lib\/animation/g, "@/components/smoothui/lib/animation"],
  [/(?:\.\.\/)+lib\/blood-overlay/g, "@/components/smoothui/lib/blood-overlay"],
  [/(?:\.\.\/)+lib\/blood-stage/g, "@/components/smoothui/lib/blood-stage"],
  [
    /(?:\.\.\/)+lib\/drawable-stage/g,
    "@/components/smoothui/lib/drawable-stage",
  ],
  [
    /(?:\.\.\/)+lib\/hydration-motion/g,
    "@/components/smoothui/lib/hydration-motion",
  ],
  [/(?:\.\.\/)+lib\/light-stage/g, "@/components/smoothui/lib/light-stage"],
  [
    /(?:\.\.\/)+lib\/prism-refraction/g,
    "@/components/smoothui/lib/prism-refraction",
  ],
  [/(?:\.\.\/)+lib\/pointer-plane/g, "@/components/smoothui/lib/pointer-plane"],
  // Same for the spring presets and the fluid-hover hook: both ship inside the
  // `lib` item so a component that imports either pulls it in as a dependency.
  [/(?:\.\.\/)+lib\/springs/g, "@/components/smoothui/lib/springs"],
  [
    /(?:\.\.\/)+hooks\/use-fluid-hover/g,
    "@/components/smoothui/lib/use-fluid-hover",
  ],
  [
    /(?:\.\.\/)+hooks\/use-hover-capable/g,
    "@/components/smoothui/lib/use-hover-capable",
  ],
  [
    /(?:\.\.\/)+hooks\/use-outside-press/g,
    "@/components/smoothui/lib/use-outside-press",
  ],
  // Blocks import the shared helpers barrel via "../../shared", which would
  // point outside the install dir (components/smoothui/<name>/) in user
  // projects.
  [/from\s+["'](?:\.\.\/)+shared["']/g, 'from "@/components/smoothui/shared"'],
];

const rewriteWorkspaceImports = (content: string): string => {
  let rewritten = content;
  for (const [pattern, replacement] of WORKSPACE_IMPORT_REWRITES) {
    rewritten = rewritten.replace(pattern, replacement);
  }
  return rewritten;
};

/** Shared hooks that install beside the lib helpers. */
const LIB_HOOK_FILES = [
  "use-fluid-hover.ts",
  "use-hover-capable.ts",
  "use-outside-press.ts",
] as const;

/** Registry name prefix of the items that carry one lib file each. */
const LIB_FILE_ITEM_PREFIX = "lib-";
const LIB_FILE_PACKAGE_PREFIX = `smoothui/lib/${LIB_FILE_ITEM_PREFIX}`;

/**
 * One-file lib items exist to be pulled in as dependencies. The public
 * listings leave them out so they do not bury the components.
 */
export const isLibFilePackage = (packageName: string): boolean =>
  packageName.startsWith(LIB_FILE_PACKAGE_PREFIX);

const smoothuiRoot = () =>
  join(process.cwd(), "..", "..", "packages", "smoothui");

/**
 * Virtual package names, one per shared lib file. A component depends on the
 * files it imports instead of installing the whole `lib` folder.
 */
const getLibFilePackageNames = async (): Promise<string[]> => {
  const entries = await readdir(join(smoothuiRoot(), "lib"), {
    withFileTypes: true,
  });
  return [
    ...entries
      .filter((entry) => entry.isFile() && TS_EXTENSION_REGEX.test(entry.name))
      .map((entry) => entry.name),
    ...LIB_HOOK_FILES,
  ].map(
    (file) =>
      `${LIB_FILE_PACKAGE_PREFIX}${file.replace(TS_EXTENSION_REGEX, "")}`,
  );
};

/** `lib/springs` (import path) → `lib-springs` (registry item). */
const importedItemName = (importPath: string): string =>
  importPath.startsWith("lib/")
    ? `${LIB_FILE_ITEM_PREFIX}${importPath.slice("lib/".length)}`
    : importPath;

const getLibFileItem = async (
  packageName: string,
  style?: string | null,
): Promise<RegistryItem> => {
  const itemName = packageName.slice("smoothui/lib/".length);
  const file = `${itemName.slice(LIB_FILE_ITEM_PREFIX.length)}.ts`;
  const isHook = (LIB_HOOK_FILES as readonly string[]).includes(file);
  const [source, manifest] = await Promise.all([
    readFile(join(smoothuiRoot(), isHook ? "hooks" : "lib", file), "utf-8"),
    readFile(join(smoothuiRoot(), "lib", "package.json"), "utf-8"),
  ]);
  // Siblings are separate items here, so they are imported by alias.
  const content = rewriteWorkspaceImports(source).replace(
    SIBLING_FROM_REGEX,
    'from "@/components/smoothui/lib/$1"',
  );
  const registryDependencies = new Set<string>();
  for (const [, importPath] of content.matchAll(SMOOTHUI_IMPORT_REGEX)) {
    registryDependencies.add(
      registryDependencyUrl(importedItemName(importPath), style),
    );
  }
  if (collectUsedTokens(content).length > 0) {
    registryDependencies.add(registryDependencyUrl(TOKENS_ITEM_NAME, style));
  }

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    author: "Eduardo Calvo <edu@smoothui.dev>",
    dependencies: Object.keys(JSON.parse(manifest).dependencies ?? {}).filter(
      (dep) => content.includes(`from "${dep}`),
    ),
    description: `Shared ${file} helper for SmoothUI components`,
    files: [
      {
        content,
        path: file,
        target: `components/smoothui/lib/${file}`,
        type: "registry:lib",
      },
    ],
    name: itemName,
    registryDependencies: Array.from(registryDependencies),
    title: toTitleCase(itemName),
    type: "registry:lib",
  };
};

const toTitleCase = (name: string): string =>
  name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

// Workspace package name → registry item short name, when they differ
const WORKSPACE_DEP_ALIASES = new Map([["blocks-shared", "shared"]]);

// Cache filtered package names for repeated lookups
const FILTERED_PACKAGES = new Set([
  "shadcn-ui",
  "smoothui-utils",
  "typescript-config",
  "patterns",
]);
const FILTERED_DEPS = new Set([
  "react",
  "react-dom",
  "@repo/shadcn-ui",
  "@repo/smoothui-utils",
  "@smoothui/data",
]);

/** Headless deps that belong only to one twin — strip the other when packaging. */
const BASE_ONLY_DEPS = new Set(["@base-ui/react"]);
const RADIX_ONLY_DEPS = new Set(["radix-ui", "@radix-ui/react-slot"]);
const LEGACY_ONLY_ADAPTERS = new Set(["cmdk", "react-day-picker"]);
// The UI SDK adapter and its core must ship at the same tested beta.
const PINNED_NPM_DEPS = new Set(["@ui-sdk/core", "@ui-sdk/react"]);
// Physics behavior is tuned against the workspace Rapier build.
const REGISTRY_VERSIONED_DEPS = new Set([
  ...PINNED_NPM_DEPS,
  "@dimforge/rapier3d-compat",
]);
const FILTERED_DEV_DEPS = new Set([
  "@repo/typescript-config",
  "@types/react",
  "@types/react-dom",
  "typescript",
]);

const getAllPackagePaths = async (currentPath = ""): Promise<string[]> => {
  // Turbopack traces join(baseDir, dynamic) as the whole project. Keep
  // process.cwd() plus the fixed packages/smoothui prefix at every join so
  // analysis can bound the walk to that tree (same path as before).
  const fullPath = join(
    process.cwd(),
    "..",
    "..",
    "packages",
    "smoothui",
    currentPath,
  );
  const entries = await readdir(fullPath, { withFileTypes: true });
  const directories = entries.filter((entry) => entry.isDirectory());

  const nested = await Promise.all(
    directories.map(async (entry): Promise<string[]> => {
      const entryPath = join(currentPath, entry.name);

      // Check if this directory has a package.json
      try {
        const packageJsonPath = join(
          process.cwd(),
          "..",
          "..",
          "packages",
          "smoothui",
          entryPath,
          "package.json",
        );
        await stat(packageJsonPath);
        return [entryPath];
      } catch {
        // No package.json, recurse into subdirectories
        return getAllPackagePaths(entryPath);
      }
    }),
  );

  return nested.flat();
};

export const getAllPackageNames = async (): Promise<string[]> => {
  const packagesDir = join(process.cwd(), "..", "..", "packages");
  const packageDirectories = await readdir(packagesDir, {
    withFileTypes: true,
  });

  // Get top-level packages
  const topLevelPackageNames = packageDirectories
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name)
    .filter((name) => !FILTERED_PACKAGES.has(name));

  // Get nested packages in smoothui
  let smoothuiPackages: string[] = [];
  let libFilePackages: string[] = [];
  try {
    [smoothuiPackages, libFilePackages] = await Promise.all([
      getAllPackagePaths(),
      getLibFilePackageNames(),
    ]);
  } catch {
    // smoothui directory might not exist
  }

  // Combine all package names
  return [
    ...topLevelPackageNames,
    ...smoothuiPackages.map((path) => join("smoothui", path)),
    ...libFilePackages,
  ];
};

const comparePackageNames = (left: string, right: string): number => {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
};

/**
 * Registry items that ship Base and Radix twins. Derived from the files on
 * disk (`*.base.tsx` + `*.radix.tsx`), not a hand-synced name list. Adding a
 * twin pair is enough for dual-style CI to cover it.
 */
export const getDualPrimitivePackageNames = async (): Promise<string[]> => {
  const names = await getAllPackageNames();
  const packagesRoot = join(process.cwd(), "..", "..", "packages");

  const discovered = await Promise.all(
    names.map(async (name) => {
      try {
        const files = await readdir(join(packagesRoot, name));
        return isDualPrimitivePackage(files) ? name : null;
      } catch {
        // Not a package directory, or unreadable — skip.
        return null;
      }
    }),
  );

  return discovered
    .filter((name): name is string => name !== null)
    .sort(comparePackageNames);
};

// Use React.cache() for per-request deduplication
export const getAllPackageNameMapping = cache(
  async (): Promise<Map<string, string>> => {
    const fullNames = await getAllPackageNames();
    const mapping = new Map<string, string>();

    for (const fullName of fullNames) {
      const shortName = fullName.split("/").at(-1) || fullName;
      mapping.set(shortName, fullName);
    }

    return mapping;
  },
);

const registryFileType = (
  name: string,
): "registry:block" | "registry:component" | "registry:lib" | "registry:ui" => {
  if (name === "data" || name === "smoothui/lib") {
    return "registry:lib";
  }
  if (name === "smoothui/blocks/shared") {
    return "registry:component";
  }
  // Templates ship as blocks: multi-file, page-level, and installed as a unit.
  if (
    name.startsWith("smoothui/blocks/") ||
    name.startsWith("smoothui/templates/")
  ) {
    return "registry:block";
  }
  return "registry:ui";
};

// Use React.cache() for per-request deduplication.
// Second arg: components.json `style` (e.g. base-nova). Omit / null = Base
// twin for plain `/r/{name}.json` (product default).
export const getPackage = cache(
  async (packageName: string, style?: string | null) => {
    if (isLibFilePackage(packageName)) {
      return getLibFileItem(packageName, style);
    }

    const packageDir = join(process.cwd(), "..", "..", "packages", packageName);
    const packagePath = join(packageDir, "package.json");
    const packageJson = JSON.parse(await readFile(packagePath, "utf-8"));

    // Extract the actual package name from the path (e.g., "ai-branch" from "smoothui/components/ai-branch")
    const packageNameParts = packageName.split("/");
    const actualPackageName = packageNameParts.at(-1) || packageName;
    const wantsUiSdk = isUiSdkStyle(style);
    const primitiveStyle: RegistryPrimitiveStyle = resolvePrimitiveStyle(
      wantsUiSdk ? null : style,
    );
    const dependencyStyle = wantsUiSdk ? UI_SDK_REGISTRY_STYLE : style;

    const packageFiles = await readdir(packageDir, { withFileTypes: true });
    const sourceFiles = packageFiles.filter(
      (file) =>
        file.isFile() &&
        !file.name.includes(".config.") &&
        (file.name.endsWith(".tsx") ||
          (file.name.endsWith(".ts") && !file.name.endsWith(".d.ts"))),
    );
    // Only dual (Base + Radix twin) items list both headless libs; every other
    // item needs the deps it declares, whichever style the installer picked.
    const isDualPackage = isDualPrimitivePackage(
      sourceFiles.map((file) => file.name),
    );
    const uiSdkEntry = `${actualPackageName}.ui-sdk.tsx`;
    const hasUiSdkEntry = sourceFiles.some((file) => file.name === uiSdkEntry);
    const usesUiSdkEntry = hasUiSdkEntry && wantsUiSdk;

    // Use Set for O(1) lookups instead of array includes
    const deps = packageJson.dependencies || {};
    const smoothuiDependencies = Object.keys(deps).filter(
      (dep) =>
        dep.startsWith("@repo") &&
        dep !== "@repo/shadcn-ui" &&
        dep !== "@repo/smoothui-utils",
    );
    const smoothuiDepsSet = new Set(smoothuiDependencies);

    const dependencyNames = Object.keys(deps).filter((dep) => {
      if (FILTERED_DEPS.has(dep) || smoothuiDepsSet.has(dep)) {
        return false;
      }
      if (hasUiSdkEntry && !usesUiSdkEntry && PINNED_NPM_DEPS.has(dep)) {
        return false;
      }
      if (
        usesUiSdkEntry &&
        (BASE_ONLY_DEPS.has(dep) ||
          RADIX_ONLY_DEPS.has(dep) ||
          LEGACY_ONLY_ADAPTERS.has(dep) ||
          dep.startsWith("@radix-ui/"))
      ) {
        return false;
      }
      // Dual primitives list both headless libs; only ship the active twin's deps.
      if (
        isDualPackage &&
        primitiveStyle === "base" &&
        RADIX_ONLY_DEPS.has(dep)
      ) {
        return false;
      }
      if (
        isDualPackage &&
        primitiveStyle === "radix" &&
        BASE_ONLY_DEPS.has(dep)
      ) {
        return false;
      }
      // Prefer scoped @radix-ui/* only for the radix twin.
      if (
        isDualPackage &&
        primitiveStyle === "base" &&
        dep.startsWith("@radix-ui/")
      ) {
        return false;
      }
      return true;
    });
    const dependencies = dependencyNames.map((dep) =>
      REGISTRY_VERSIONED_DEPS.has(dep) ? `${dep}@${deps[dep]}` : dep,
    );

    const devDeps = packageJson.devDependencies || {};
    const devDependencies = Object.keys(devDeps).filter(
      (dep) => !FILTERED_DEV_DEPS.has(dep),
    );

    const isData = packageName === "data";

    // CSS modules are consumed as a module (`import styles from "./x.module.css"`),
    // so they have to ship as real files next to the component. Only global CSS
    // gets folded into the registry `css` field, which the walk below builds from
    // `@layer` at-rules — a module has none, so folding one in would silently drop
    // every rule and leave the installed component importing a file that is not
    // there.
    const cssModuleFiles = packageFiles.filter(
      (file) => file.isFile() && file.name.endsWith(".module.css"),
    );

    const cssFiles = packageFiles.filter(
      (file) =>
        file.isFile() &&
        file.name.endsWith(".css") &&
        !file.name.endsWith(".module.css"),
    );

    const fileType = registryFileType(packageName);

    const files: RegistryItem["files"] = [];

    if (isDualPackage || usesUiSdkEntry) {
      // Ship the active twin as index.tsx so consumers import one file.
      // Drop the other twin and the re-export stub.
      const activeTwin = usesUiSdkEntry
        ? uiSdkEntry
        : twinFileName(actualPackageName, primitiveStyle);
      const twinContent = await readFile(join(packageDir, activeTwin), "utf-8");
      files.push({
        content: rewriteWorkspaceImports(twinContent),
        path: "index.tsx",
        target: `components/smoothui/${actualPackageName}/index.tsx`,
        type: fileType,
      });

      const extraSourceFiles = sourceFiles.filter(
        (file) =>
          file.name !== "index.tsx" &&
          !file.name.endsWith(".ui-sdk.tsx") &&
          !file.name.endsWith(".base.tsx") &&
          !file.name.endsWith(".radix.tsx"),
      );
      const extraContents = await Promise.all(
        extraSourceFiles.map(async (file) => ({
          content: await readFile(join(packageDir, file.name), "utf-8"),
          file,
        })),
      );
      for (const { content, file } of extraContents) {
        files.push({
          content: rewriteWorkspaceImports(content),
          path: file.name,
          target: `components/smoothui/${actualPackageName}/${file.name}`,
          type: fileType,
        });
      }
    } else {
      const sourceContents = await Promise.all(
        sourceFiles
          .filter((file) => !file.name.endsWith(".ui-sdk.tsx"))
          .map(async (file) => ({
            content: await readFile(join(packageDir, file.name), "utf-8"),
            file,
          })),
      );
      for (const { content, file } of sourceContents) {
        files.push({
          content: rewriteWorkspaceImports(content),
          path: file.name,
          target: isData
            ? `lib/smoothui-data/${file.name}`
            : `components/smoothui/${actualPackageName}/${file.name}`,
          type: fileType,
        });
      }
    }

    // Shared hooks live in packages/smoothui/hooks but install beside the
    // other shared helpers, so the `lib` item carries them.
    if (packageName === "smoothui/lib") {
      files.push(
        ...(await Promise.all(
          LIB_HOOK_FILES.map(async (hookFile) => ({
            content: await readFile(
              join(packageDir, "..", "hooks", hookFile),
              "utf-8",
            ),
            path: hookFile,
            target: `components/smoothui/lib/${hookFile}`,
            type: fileType,
          })),
        )),
      );
    }

    // Relative to the component dir, so the `./x.module.css` import in the source
    // keeps resolving once installed.
    files.push(
      ...(await Promise.all(
        cssModuleFiles.map(async (file) => ({
          content: await readFile(join(packageDir, file.name), "utf-8"),
          path: file.name,
          target: `components/smoothui/${actualPackageName}/${file.name}`,
          type: fileType,
        })),
      )),
    );

    // Detect shadcn-ui dependencies from @/components/ui imports
    const shadcnDependencies =
      files
        .map((f) => f.content)
        .join("\n")
        .match(SHADCN_IMPORT_REGEX)
        ?.map((path) => path.split("/").pop())
        .filter((name): name is string => !!name) || [];

    // Detect relative imports to other smoothui components/blocks
    const allContent = files.map((f) => f.content).join("\n");
    const relativeMatches = Array.from(
      allContent.matchAll(RELATIVE_IMPORT_REGEX),
    );
    const relativeImports = relativeMatches
      .map((match) => match[1])
      .filter((name): name is string => !!name);

    const registryDependencies = new Set<string>(shadcnDependencies);

    // Add smoothui dependencies from package.json
    for (const dep of smoothuiDependencies) {
      const raw = dep.replace("@repo/", "");
      const pkg = WORKSPACE_DEP_ALIASES.get(raw) ?? raw;

      if (pkg !== actualPackageName) {
        registryDependencies.add(registryDependencyUrl(pkg, dependencyStyle));
      }
    }

    // Add relative imports as registry dependencies
    for (const relativeImport of relativeImports) {
      registryDependencies.add(
        registryDependencyUrl(relativeImport, dependencyStyle),
      );
    }

    // Add cross-item imports detected in the rewritten content
    // (@/components/smoothui/<name> covers components and the shared barrel)
    for (const match of allContent.matchAll(SMOOTHUI_IMPORT_REGEX)) {
      const [, importPath] = match;
      const name = importedItemName(importPath);
      if (name !== actualPackageName) {
        registryDependencies.add(registryDependencyUrl(name, dependencyStyle));
      }
    }

    if (!isData && SMOOTHUI_DATA_IMPORT_REGEX.test(allContent)) {
      registryDependencies.add(registryDependencyUrl("data", style));
    }

    // SmoothUI-only tokens (`brand`, the `smooth-*` ramp, the button colour
    // families) exist nowhere in a plain shadcn project, so anything referencing
    // one has to pull the tokens item in alongside itself.
    if (collectUsedTokens(allContent).length > 0) {
      registryDependencies.add(registryDependencyUrl(TOKENS_ITEM_NAME, style));
    }

    const css: RegistryItem["css"] = {};

    const processedCssFiles = await Promise.all(
      cssFiles.map(async (file) => {
        const contents = await readFile(join(packageDir, file.name), "utf-8");

        // Process CSS with PostCSS to handle nested selectors
        return postcss([postcssNested]).process(contents, {
          from: undefined,
        });
      }),
    );

    for (const processed of processedCssFiles) {
      // Parse the processed CSS and convert to JSON structure
      const ast = postcss.parse(processed.css);

      ast.walkAtRules("layer", (atRule) => {
        const layerName = `@layer ${atRule.params}`;
        css[layerName] = {};

        // First pass: process non-media rules
        atRule.walkRules((rule) => {
          // Skip rules that are inside media queries
          if (
            rule.parent &&
            rule.parent.type === "atrule" &&
            (rule.parent as AtRule).name === "media"
          ) {
            return;
          }

          const { selector } = rule;
          const ruleObj: Record<string, string> = {};

          // Process all declarations
          rule.walkDecls((decl) => {
            ruleObj[decl.prop] = decl.value;
          });

          if (Object.keys(ruleObj).length > 0) {
            css[layerName][selector] = ruleObj;
          }
        });

        // Second pass: process media query rules as top-level entries
        atRule.walkAtRules("media", (mediaRule) => {
          const mediaQuery = `@media ${mediaRule.params}`;

          // Create a top-level media query entry if it doesn't exist
          if (!css[layerName][mediaQuery]) {
            css[layerName][mediaQuery] = {};
          }

          mediaRule.walkRules((rule) => {
            const { selector } = rule;
            const mediaObj: Record<string, string> = {};

            rule.walkDecls((decl) => {
              mediaObj[decl.prop] = decl.value;
            });

            if (Object.keys(mediaObj).length > 0) {
              // Store the selector inside the media query
              css[layerName][mediaQuery][selector] = mediaObj;
            }
          });
        });
      });
    }

    let type: RegistryItem["type"] = fileType;
    // ResponsiveCombobox uses the SDK even on the default and Radix routes.
    if (dependencyNames.includes("@ui-sdk/react")) {
      css["@layer ui-sdk"] = {};
      css['@import "@ui-sdk/core/layer.css"'] = {};
    }

    if (!files.length && Object.keys(css).length) {
      type = "registry:style";
    }

    const response: RegistryItem = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      author: "Eduardo Calvo <edu@smoothui.dev>",
      css,
      dependencies,
      description: packageJson.description,
      devDependencies,
      files,
      name: actualPackageName,
      registryDependencies: Array.from(registryDependencies),
      title: toTitleCase(actualPackageName),
      type,
    };

    return response;
  },
);
