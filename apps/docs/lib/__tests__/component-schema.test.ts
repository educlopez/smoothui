import { ComponentSchema } from "@docs/components/component-schema";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

const payload = /<script[^>]*>(.*?)<\/script>/s;

function renderSchema(props: ComponentProps<typeof ComponentSchema>) {
  const match = payload.exec(
    renderToStaticMarkup(createElement(ComponentSchema, props))
  );
  if (!match) {
    throw new Error("Missing component JSON-LD script");
  }

  return JSON.parse(match[1]);
}

describe("component docs JSON-LD", () => {
  it.each([
    ["components", "siri-orb", "siri-orb", "Siri Orb"],
    ["primitives", "tabs", "tabs", "Tabs"],
    ["templates", "chat", "chat-template", "Chat"],
  ])(
    "links the %s registry item without claiming it is an app",
    (section, slug, installer, title) => {
      const schema = renderSchema({
        dependencies: ["motion"],
        description: "Installable React source.",
        installer,
        slugs: [section, slug],
        title,
      });

      expect(schema).toMatchObject({
        "@type": "TechArticle",
        about: {
          "@type": "SoftwareSourceCode",
          associatedMedia: {
            "@type": "MediaObject",
            contentUrl: `https://smoothui.dev/r/${installer}.json`,
            description: "Dependencies listed in the docs: motion",
            encodingFormat: "application/json",
          },
        },
        url: `https://smoothui.dev/docs/${section}/${slug}`,
      });
      expect(schema.about).not.toHaveProperty("targetProduct");
      expect(JSON.stringify(schema)).not.toContain("SoftwareApplication");
      expect(schema).not.toHaveProperty("dateModified");
    }
  );

  it("does not claim a download for a document without an installer", () => {
    const schema = renderSchema({
      description: "Animation fundamentals.",
      slugs: ["guides", "animation-best-practices"],
      title: "Animation Best Practices",
    });

    expect(schema["@type"]).toBe("TechArticle");
    expect(schema).not.toHaveProperty("about");
  });
});
