import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { LOCKFILES, PATH_PATTERNS } from "../constants.js";
import type { ProjectConfig } from "../types.js";

const PACKAGE_MANAGER_REGEX = /^(npm|pnpm|yarn|bun)@/;
// Match strings first: alias keys and include globs contain literal /*.
const JSONC_TOKENS = /"(?:\\.|[^"\\])*"|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g;
const TRAILING_COMMA = /,(?=\s*[}\]])/g;

export const detectPackageManager = (): ProjectConfig["packageManager"] => {
  const cwd = process.cwd();

  for (const { file, cmd } of LOCKFILES) {
    if (existsSync(join(cwd, file))) {
      return cmd;
    }
  }

  // Check packageManager field in package.json
  const pkgPath = join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
      if (pkg.packageManager) {
        const match = pkg.packageManager.match(PACKAGE_MANAGER_REGEX);
        if (match) {
          return match[1] as ProjectConfig["packageManager"];
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  return "npm";
};

export const detectComponentPath = (): string | null => {
  const cwd = process.cwd();

  for (const pattern of PATH_PATTERNS) {
    if (existsSync(join(cwd, pattern))) {
      return pattern;
    }
  }

  return null;
};

const projectAlias = (
  paths: Record<string, unknown>,
  baseUrl = ".",
): Pick<ProjectConfig, "alias" | "aliasRoot"> | undefined => {
  const keys = new Set(["@/*", "~/*", ...Object.keys(paths)]);
  for (const key of keys) {
    const targets = paths[key];
    if (!(key.endsWith("/*") && Array.isArray(targets))) {
      continue;
    }
    const [target] = targets;
    if (typeof target !== "string" || !target.endsWith("*")) {
      continue;
    }
    const root = relative(process.cwd(), resolve(baseUrl, target.slice(0, -1)));
    // Never use arbitrary tsconfig targets as installation directories.
    if (root === "" || root === "src" || root === "app") {
      return { alias: key.slice(0, -2), aliasRoot: root || "." };
    }
  }
};

const detectProjectAlias = (): Pick<ProjectConfig, "alias" | "aliasRoot"> => {
  const cwd = process.cwd();
  const configFiles = ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"];

  for (const configFile of configFiles) {
    const configPath = join(cwd, configFile);
    if (existsSync(configPath)) {
      try {
        const content = readFileSync(configPath, "utf-8");
        const cleaned = content
          .replace(JSONC_TOKENS, (token) =>
            token.startsWith('"') ? token : "",
          )
          .replace(TRAILING_COMMA, "");
        const config = JSON.parse(cleaned);

        const { paths, baseUrl } = config.compilerOptions ?? {};
        const mapping = paths && projectAlias(paths, baseUrl);
        if (mapping) {
          return mapping;
        }
      } catch {
        // ignore parse errors
      }
    }
  }

  return { alias: "@" };
};

export const detectAlias = (): string => detectProjectAlias().alias;

export const detectConfig = (): ProjectConfig => {
  const mapping = detectProjectAlias();
  return {
    ...mapping,
    componentPath: mapping.aliasRoot
      ? join(mapping.aliasRoot, "components")
      : detectComponentPath() ||
        (existsSync("src") ? "src/components" : "components"),
    packageManager: detectPackageManager(),
  };
};
