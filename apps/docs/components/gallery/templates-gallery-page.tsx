import { getTemplates } from "@docs/lib/templates-gallery";
import { CatalogueGrid } from "./catalogue-grid";
import { ShowcasePreviewCard } from "./showcase-preview-card";

export const TemplatesGalleryPage = () => (
  <div className="not-prose" data-template-showcase="">
    <CatalogueGrid columns={2}>
      {getTemplates().map(({ added, href, installer, isNew, title }) => (
        <li className="min-w-0" key={installer}>
          <ShowcasePreviewCard
            added={added}
            href={href}
            id={installer}
            isNew={isNew}
            title={title}
          />
        </li>
      ))}
    </CatalogueGrid>
  </div>
);
