import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CHANGELOG } from "../changelog-data";

it("links the latest changelog notification to its website release notes", () => {
  const [latest] = CHANGELOG;
  const page = readFileSync(
    new URL("../../content/docs/guides/changelog.mdx", import.meta.url),
    "utf8"
  );
  const heading = page.split("\n").find((line) => line.startsWith("## "));

  expect(latest.href).toBe(
    `/docs/guides/changelog#${heading?.slice(3).toLowerCase().replaceAll(" ", "-")}`
  );
  expect(page).toContain(
    `<ChangelogEntry date="${latest.date}" version="${latest.version}" title="${latest.title}">`
  );
});
