import {
  getAllPackageNameMapping,
  getPackage,
  isLibFilePackage,
} from "./package";
import { UI_SDK_REGISTRY_STYLE } from "./registry-style";

type Item = Awaited<ReturnType<typeof getPackage>>;

const REGISTRY_DEPENDENCY =
  /^https:\/\/smoothui\.dev\/r\/(?:ui-sdk\/([a-z0-9-]+)|(data|tokens))\.json$/;
const OTHER_BACKEND =
  /^(?:@base-ui\/|@radix-ui\/|@react-aria\/|@react-stately\/|(?:radix-ui|react-aria-components|cmdk|vaul|react-day-picker|sonner)(?:@|$))/;
const SDK_REACT = /^@ui-sdk\/react(?:@|$)/;
const BACKEND_IMPORT =
  /(?:from\s+|import\s*\(\s*|import\s+)["'](@base-ui\/[^"']+|@radix-ui\/[^"']+|radix-ui(?:\/[^"']*)?|@react-aria\/[^"']+|@react-stately\/[^"']+|react-aria-components|cmdk|vaul|react-day-picker|sonner)["']/;

type SdkResolution =
  | { item: Item; status: "ui-sdk" | "shared" }
  | { reason: string; status: "unavailable" };

function directBlocker(item: Item): string | undefined {
  const dependency = item.dependencies?.find((dep) => OTHER_BACKEND.test(dep));
  if (dependency) {
    return `Requires ${dependency}`;
  }
  for (const file of item.files ?? []) {
    const backend = file.content?.match(BACKEND_IMPORT)?.[1];
    if (backend) {
      return `Imports ${backend} in ${file.path}`;
    }
  }
}

export async function createUiSdkRegistry() {
  const mapping = await getAllPackageNameMapping();
  const payloads = new Map<string, Promise<Item>>();

  function load(packageName: string) {
    const existing = payloads.get(packageName);
    if (existing) {
      return existing;
    }
    const item = getPackage(packageName, UI_SDK_REGISTRY_STYLE);
    payloads.set(packageName, item);
    return item;
  }

  async function resolve(
    name: string,
    ancestors: readonly string[] = [],
  ): Promise<SdkResolution> {
    const packageName = mapping.get(name);
    if (!packageName || ancestors.includes(name)) {
      return {
        reason: packageName
          ? `Circular registry dependency: ${[...ancestors, name].join(" / ")}`
          : `Registry item not found: ${name}`,
        status: "unavailable",
      };
    }

    const item = await load(packageName);
    const reason = directBlocker(item);
    if (reason) {
      return { reason, status: "unavailable" };
    }

    for (const dep of item.registryDependencies ?? []) {
      const match = dep.match(REGISTRY_DEPENDENCY);
      if (!match) {
        return {
          reason: `Unverified registry dependency: ${dep}`,
          status: "unavailable",
        };
      }
      const [, bundledName] = match;
      if (bundledName) {
        // biome-ignore lint/performance/noAwaitInLoops: stop at the first blocker without walking the rest of the tree
        const child = await resolve(bundledName, [...ancestors, name]);
        if (child.status === "unavailable") {
          return {
            reason: `${bundledName}: ${child.reason}`,
            status: "unavailable",
          };
        }
      }
    }

    return {
      item,
      status: item.dependencies?.some((dep) => SDK_REACT.test(dep))
        ? "ui-sdk"
        : "shared",
    };
  }

  return {
    isListed: (name: string) => !isLibFilePackage(mapping.get(name) ?? ""),
    names: [...mapping.keys()].sort(),
    resolve,
  };
}

export async function getUiSdkCatalogue() {
  const { isListed, names, resolve } = await createUiSdkRegistry();
  const entries = await Promise.all(
    names.filter(isListed).map(async (name) => {
      const result = await resolve(name);
      return result.status === "unavailable"
        ? { name, ...result }
        : {
            name,
            status: result.status,
            title: result.item.title,
            type: result.item.type,
          };
    }),
  );
  return {
    coverage: { edition: UI_SDK_REGISTRY_STYLE, items: entries },
    registry: {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      homepage: "https://smoothui.dev/",
      items: entries.flatMap((entry) =>
        entry.status === "unavailable"
          ? []
          : [{ name: entry.name, title: entry.title, type: entry.type }],
      ),
      name: "smoothui-sdk",
    },
  };
}
