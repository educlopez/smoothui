import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { getPackage } from "../package";

const DOCS_ROOT = join(fileURLToPath(import.meta.url), "../../..");
const MEDIA = /["'`]((?:https?:\/\/[^/]+)?\/examples\/[^"'`]*)["'`]/g;

it("resolves installed defaults on SmoothUI, not the consumer's public folder", async () => {
  const cwd = process.cwd();
  process.chdir(DOCS_ROOT);
  try {
    for (const name of [
      "data",
      "smoothui/components/app-download-stack",
      "smoothui/blocks/shared",
      "smoothui/blocks/features/features-3",
    ]) {
      const item = await getPackage(name);
      const content = item.files.map((file) => file.content).join("\n");
      const sources = Array.from(content.matchAll(MEDIA), (match) => match[1]);
      expect(sources.length).toBeGreaterThan(0);
      for (const src of sources) {
        const url = new URL(src);
        expect(url.origin).toBe("https://smoothui.dev");
        expect(existsSync(join(DOCS_ROOT, "public", url.pathname))).toBe(true);
      }
    }
  } finally {
    process.chdir(cwd);
  }
});
