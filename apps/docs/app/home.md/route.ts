import { faqs } from "@docs/components/landing/faqs-data";
import { BLOCK_COUNT, UI_COUNT } from "@docs/lib/generated/counts";

const markdown = `---
title: SmoothUI
url: https://smoothui.dev/
---

# SmoothUI

Open-source animated React components for Tailwind CSS and shadcn/ui.

## Explore

- [${UI_COUNT} primitives and components](https://smoothui.dev/docs/components)
- [Charts](https://smoothui.dev/docs/charts)
- [${BLOCK_COUNT} blocks](https://smoothui.dev/docs/blocks)
- [Templates](https://smoothui.dev/docs/templates)
- [Interface sounds](https://smoothui.dev/sounds)
- [UI Craft](https://ui-craft.smoothui.dev)

## For agents

- [Set up MCP](https://smoothui.dev/docs/guides/mcp)
- [Catalogue and installation commands](https://smoothui.dev/llms.txt)
- [Component metadata](https://smoothui.dev/llms-components.json)
- [Full documentation](https://smoothui.dev/llms-full.txt)
- [Source on GitHub](https://github.com/educlopez/smoothui)

## Frequently asked questions

${faqs.map(({ question, answer }) => `### ${question}\n\n${answer}`).join("\n\n")}
`;

export function GET() {
  return new Response(markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
