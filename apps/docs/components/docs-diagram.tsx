import { render } from "pele";
import { useId } from "react";

const ID_PUNCTUATION = /[^a-zA-Z0-9_-]/g;

interface DocsDiagramProps {
  caption?: string;
  chart: string;
  label: string;
}

/** Mermaid from checked-in MDX, rendered once on the server. */
export function DocsDiagram({ caption, chart, label }: DocsDiagramProps) {
  const idPrefix = `docs-diagram-${useId().replace(ID_PUNCTUATION, "")}`;
  const { svg } = render(chart.trim(), {
    fontFamily: "system-ui, sans-serif",
    fontFamilyMono: "monospace",
    fontSize: 14,
    idPrefix,
    images: false,
    links: false,
  });

  return (
    <figure className="docs-article-figure not-prose">
      <div className="docs-panel docs-article-stage overflow-x-auto">
        <div
          aria-label={label}
          className="pele docs-diagram"
          role="img"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG comes from Pele, with links and images disabled, and source is checked-in MDX only.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}
