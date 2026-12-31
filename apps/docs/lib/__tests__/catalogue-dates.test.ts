import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { byNewest } from "../catalogue-dates";
import manifest from "../generated/component-added.json";

const DOCS = join(import.meta.dirname, "../../content/docs");
const PREVIEW_TAG = /<Preview\s+path="([^"]+)"/g;
const SECTIONS = ["components", "charts", "primitives", "templates"];

const pages = (section: string) =>
  readdirSync(join(DOCS, section)).filter(
    (name) => name.endsWith(".mdx") && name !== "index.mdx",
  );

describe("catalogue dates", () => {
  it("dates every entry; run `pnpm calculate-new` when this fails", () => {
    const entries = [
      ...SECTIONS.flatMap((section) =>
        pages(section).map((name) => `${section}/${name.replace(".mdx", "")}`),
      ),
      ...pages("blocks").flatMap((name) =>
        Array.from(
          readFileSync(join(DOCS, "blocks", name), "utf8").matchAll(
            PREVIEW_TAG,
          ),
          (match) => `blocks/${match[1]}`,
        ),
      ),
    ];
    const missing = entries.filter(
      (entry) => !Object.hasOwn(manifest.added, entry),
    );
    expect(missing).toEqual([]);
  });

  it("sorts newest first, then by title", () => {
    const order = [
      { key: "templates/chat", title: "Chat" },
      { key: "templates/workshop", title: "Workshop" },
      { key: "templates/pitches", title: "Pitches" },
    ].sort(byNewest);
    expect(order.map(({ title }) => title)).toEqual([
      "Pitches",
      "Workshop",
      "Chat",
    ]);
  });
});
