import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import { registryItemSchema, registrySchema } from "shadcn/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET } from "../../app/r/[name]/[component]/route";
import { getPackage } from "../package";
import { createUiSdkRegistry, getUiSdkCatalogue } from "../registry-ui-sdk";

const docsRoot = fileURLToPath(new URL("../../", import.meta.url));
const initialCwd = process.cwd();

beforeAll(() => process.chdir(docsRoot));
afterAll(() => process.chdir(initialCwd));

describe("UI SDK edition", () => {
  it("installs the selected adapter and layer without changing the existing twins", async () => {
    const [base, radix, sdk] = await Promise.all([
      getPackage("smoothui/components/checkbox"),
      getPackage("smoothui/components/checkbox", "radix-nova"),
      getPackage("smoothui/components/checkbox", "ui-sdk"),
    ]);

    expect(base.dependencies).toContain("@base-ui/react");
    expect(radix.dependencies).toContain("radix-ui");
    expect(base.dependencies.join(" ")).not.toContain("@ui-sdk/");
    expect(radix.dependencies.join(" ")).not.toContain("@ui-sdk/");
    expect(
      sdk.dependencies.filter((dep) => dep.startsWith("@ui-sdk/")),
    ).toEqual(["@ui-sdk/core@0.1.0-beta.24", "@ui-sdk/react@0.1.0-beta.24"]);
    expect(sdk.dependencies).not.toContain("@base-ui/react");
    expect(sdk.dependencies).not.toContain("radix-ui");
    expect(sdk.files).toMatchObject([
      {
        content: expect.stringContaining("@ui-sdk/react/checkbox"),
        target: "components/smoothui/checkbox/index.tsx",
      },
    ]);
    expect(sdk.css).toHaveProperty('@import "@ui-sdk/core/layer.css"');
  });

  it("includes the SDK layer on every route that ships its combobox", async () => {
    for (const style of [null, "radix-nova", "ui-sdk"]) {
      const item = await getPackage(
        "smoothui/components/responsive-combobox",
        style,
      );
      expect(item.css).toHaveProperty('@import "@ui-sdk/core/layer.css"');
      expect(item.css).toHaveProperty("@layer ui-sdk");
    }
  });

  it("propagates the edition transitively and excludes unresolved backends", async () => {
    const graph = await createUiSdkRegistry();
    const [group, faq, missing, direct] = await Promise.all([
      graph.resolve("toggle-group"),
      graph.resolve("faq-2"),
      graph.resolve("not-a-component"),
      graph.resolve("combobox"),
    ]);
    expect(group).toMatchObject({
      item: {
        registryDependencies: [
          "https://smoothui.dev/r/ui-sdk/toggle.json",
          "https://smoothui.dev/r/tokens.json",
        ],
      },
      status: "ui-sdk",
    });
    expect(faq).toMatchObject({
      item: {
        registryDependencies: expect.arrayContaining([
          "https://smoothui.dev/r/ui-sdk/accordion.json",
          "https://smoothui.dev/r/tokens.json",
        ]),
      },
      status: "shared",
    });
    expect(missing.status).toBe("unavailable");
    expect(direct).toMatchObject({
      status: "ui-sdk",
    });
  });

  it("serves valid shadcn payloads and distinguishes exclusions in coverage", async () => {
    const catalogue = await getUiSdkCatalogue();
    expect(registrySchema.safeParse(catalogue.registry).success).toBe(true);
    expect(catalogue.registry.items.some(({ name }) => name === "dialog")).toBe(
      true,
    );
    expect(
      catalogue.coverage.items.filter((item) => item.status === "unavailable"),
    ).toEqual([]);
    const route = (component: string) =>
      GET(new NextRequest(`https://smoothui.dev/r/ui-sdk/${component}`), {
        params: Promise.resolve({ component, name: "ui-sdk" }),
      });

    const [supported, excluded, coverage] = await Promise.all([
      route("select.json"),
      route("not-a-component.json"),
      route("coverage.json"),
    ]);
    expect(supported.status).toBe(200);
    expect(registryItemSchema.safeParse(await supported.json()).success).toBe(
      true,
    );
    expect(excluded.status).toBe(404);
    expect(coverage.status).toBe(200);
    await expect(coverage.json()).resolves.toEqual(catalogue.coverage);
    // Packages the whole catalogue, which no longer fits in five seconds on CI.
  }, 20_000);
});
