import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  getAllPackageNameMapping,
  getAllPackageNames,
  getPackage,
  isLibFilePackage,
} from "../package";

const DOCS_ROOT = join(fileURLToPath(import.meta.url), "../../..");
const LIB_IMPORT = /@\/components\/smoothui\/lib\/([a-z0-9-]+)/g;
const DEPENDENCY = /\/([a-z0-9-]+)\.json$/;
const cwd = process.cwd();

beforeAll(() => process.chdir(DOCS_ROOT));
afterAll(() => process.chdir(cwd));

const dependencyNames = (item: Awaited<ReturnType<typeof getPackage>>) =>
  (item.registryDependencies ?? []).map(
    (dep) => dep.match(DEPENDENCY)?.[1] ?? dep,
  );

/** Every file `shadcn add <name>` writes under components/smoothui/lib. */
const installedLibFiles = async (name: string) => {
  const mapping = await getAllPackageNameMapping();
  const seen = new Set<string>();
  const files = new Set<string>();
  const queue = [name];
  for (const next of queue) {
    const packageName = mapping.get(next);
    if (seen.has(next) || !packageName) {
      continue;
    }
    seen.add(next);
    const item = await getPackage(packageName);
    for (const file of item.files ?? []) {
      if (file.target?.startsWith("components/smoothui/lib/")) {
        files.add(file.path);
      }
    }
    queue.push(...dependencyNames(item));
  }
  return [...files].sort();
};

describe("shared lib files in the registry", () => {
  it("installs only the lib files a component reaches", async () => {
    expect(await installedLibFiles("agent-character")).toEqual([
      "animation.ts",
      "springs.ts",
    ]);
  });

  it("follows imports between lib files", async () => {
    const files = await installedLibFiles("blood-splatter");
    expect(files).toEqual(
      expect.arrayContaining(["blood-film.ts", "blood-fluid.ts"]),
    );
    expect(files).not.toContain("light-stage.ts");
  });

  it("declares every lib file an item imports, and never the whole folder", async () => {
    const names = await getAllPackageNames();
    const items = await Promise.all(names.map((name) => getPackage(name)));
    const missing: string[] = [];
    for (const item of items) {
      const declared = new Set(dependencyNames(item));
      if (declared.has("lib")) {
        missing.push(`${item.name} depends on the whole lib`);
      }
      const own = new Set(
        (item.files ?? []).map((file) => file.target?.split("/lib/")[1]),
      );
      for (const file of item.files ?? []) {
        for (const [, lib] of (file.content ?? "").matchAll(LIB_IMPORT)) {
          if (!(declared.has(`lib-${lib}`) || own.has(`${lib}.ts`))) {
            missing.push(`${item.name} imports ${lib}`);
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("keeps the whole lib item for projects that already use it", async () => {
    const lib = await getPackage("smoothui/lib");
    const single = (await getAllPackageNames()).filter(isLibFilePackage);
    expect(lib.files?.length).toBe(single.length);
  });
});
