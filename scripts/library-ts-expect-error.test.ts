import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findTsExpectErrorComments,
  scanLibraryTsExpectError,
} from "./library-ts-expect-error";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXPECT_ERROR = ["@ts", "expect-error"].join("-");

// TweetMedia from packages/smoothui/components/tweet-card/index.tsx before #367.
const TWEET_CARD_BEFORE_367 = `export const TweetMedia = ({ tweet }) => {
  const hasCardThumbnail =
    // ${EXPECT_ERROR} package doesn't have type definitions
    tweet?.card?.binding_values?.thumbnail_image_large?.image_value.url;
  return hasCardThumbnail ? (
    <img
      src={
        // ${EXPECT_ERROR} package doesn't have type definitions
        tweet.card.binding_values.thumbnail_image_large.image_value.url
      }
    />
  ) : null;
};
`;

describe("library ts-expect-error", () => {
  it("flags the tweet-card suppressions that #367 replaced with a typed helper", () => {
    expect(
      findTsExpectErrorComments(
        "packages/smoothui/components/tweet-card/index.tsx",
        TWEET_CARD_BEFORE_367,
      ),
    ).toEqual([
      expect.objectContaining({
        file: "packages/smoothui/components/tweet-card/index.tsx",
        line: 3,
      }),
      expect.objectContaining({
        file: "packages/smoothui/components/tweet-card/index.tsx",
        line: 8,
      }),
    ]);
  });

  it("still finds the directive after a template literal in TSX", () => {
    const source = `export const TweetBody = () => (
  <p>{\`hello\`}</p>
);
export const TweetMedia = ({ tweet }) => {
  const hasCardThumbnail =
    // ${EXPECT_ERROR} package doesn't have type definitions
    tweet?.card?.binding_values?.thumbnail_image_large?.image_value.url;
  return hasCardThumbnail;
};
`;
    expect(
      findTsExpectErrorComments(
        "packages/smoothui/components/tweet-card/index.tsx",
        source,
      ),
    ).toEqual([
      expect.objectContaining({
        line: 6,
      }),
    ]);
  });

  it("ignores the directive when it only appears in a string", () => {
    expect(
      findTsExpectErrorComments(
        "fixture.ts",
        `export const note = "${EXPECT_ERROR} package doesn't have type definitions";\n`,
      ),
    ).toEqual([]);
  });

  it("ignores JSX text that looks like a comment", () => {
    expect(
      findTsExpectErrorComments(
        "fixture.tsx",
        `export const Note = () => <div>// ${EXPECT_ERROR} is text</div>;\n`,
      ),
    ).toEqual([]);
  });

  it("finds the directive inside a JSX comment", () => {
    expect(
      findTsExpectErrorComments(
        "fixture.tsx",
        `export const Note = () => (\n  <div>\n    {/* ${EXPECT_ERROR} */}\n    <Child n="1" />\n  </div>\n);\n`,
      ),
    ).toHaveLength(1);
  });

  it("finds a doc comment at the end of the file", () => {
    expect(
      findTsExpectErrorComments(
        "fixture.ts",
        `const x = 1;\n/** ${EXPECT_ERROR} */\n`,
      ),
    ).toHaveLength(1);
  });

  it("scans the shared helpers that ship with components", () => {
    const root = mkdtempSync(path.join(tmpdir(), "ts-expect-error-"));
    try {
      for (const dir of ["components", "lib", "hooks"]) {
        mkdirSync(path.join(root, dir));
        writeFileSync(
          path.join(root, dir, "fixture.ts"),
          `// ${EXPECT_ERROR}\nexport const x = 1;\n`,
        );
      }
      expect(scanLibraryTsExpectError(root)).toHaveLength(3);
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it("keeps shipped library source free of ts-expect-error comments", () => {
    expect(
      scanLibraryTsExpectError(path.join(ROOT, "packages/smoothui")),
    ).toEqual([]);
  });
});
