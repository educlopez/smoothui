import { existsSync } from "node:fs";
import { join } from "node:path";
import { smoothUISchema } from "@docs/app/utils/schema";
import { author, authorPageSchema, authorSchema } from "@docs/lib/author";
import { describe, expect, it } from "vitest";

describe("author", () => {
  it("points at a portrait that exists", () => {
    const file = join(import.meta.dirname, "../../public", author.image);
    expect(existsSync(file)).toBe(true);
  });

  it("is the same person on the author page and as the founder", () => {
    const [organization] = smoothUISchema["@graph"];
    expect(organization.founder).toEqual(authorSchema);
    expect(authorPageSchema.mainEntity["@id"]).toBe(authorSchema["@id"]);
  });
});
