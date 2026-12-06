import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import componentPackage from "../../../../packages/smoothui/components/responsive-combobox/package.json";
import { getPackage } from "../package";

const DOCS_ROOT = join(fileURLToPath(import.meta.url), "../../..");
const UI_SDK_DEPENDENCY = /^@ui-sdk\//;
const EXACT_UI_SDK_VERSION = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/;

describe("responsive Combobox registry", () => {
  it("installs the pinned SDK only for the opt-in component", async () => {
    const previousCwd = process.cwd();
    process.chdir(DOCS_ROOT);
    try {
      const [responsive, radix, existing] = await Promise.all([
        getPackage("smoothui/components/responsive-combobox"),
        getPackage("smoothui/components/responsive-combobox", "radix-nova"),
        getPackage("smoothui/components/combobox"),
      ]);
      const sdkDependencies = responsive.dependencies.filter((dependency) =>
        UI_SDK_DEPENDENCY.test(dependency)
      );

      const { "@ui-sdk/core": core, "@ui-sdk/react": react } =
        componentPackage.dependencies;
      expect(core).toMatch(EXACT_UI_SDK_VERSION);
      expect(react).toBe(core);
      expect(sdkDependencies).toEqual([
        `@ui-sdk/core@${core}`,
        `@ui-sdk/react@${react}`,
      ]);
      expect(radix.dependencies).toEqual(responsive.dependencies);
      expect(responsive.registryDependencies).toEqual([
        "https://smoothui.dev/r/tokens.json",
      ]);
      expect(responsive.files).toMatchObject([
        {
          content: expect.stringContaining('from "@ui-sdk/react/combobox"'),
          target: "components/smoothui/responsive-combobox/index.tsx",
        },
      ]);
      expect(existing.dependencies).toContain("cmdk");
      expect(
        existing.dependencies.some((dep) => UI_SDK_DEPENDENCY.test(dep))
      ).toBe(false);
    } finally {
      process.chdir(previousCwd);
    }
  });
});
