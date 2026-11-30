import { getTemplates } from "@docs/lib/templates-gallery";

import { ShowcasePreviewCard } from "./showcase-preview-card";

/** Server wrapper for the templates index, used as an MDX component. */
export const TemplatesGalleryPage = () => {
  const templates = getTemplates();
  return (
    <ul
      className="not-prose m-0 list-none space-y-10 p-0"
      data-template-showcase=""
    >
      {templates.map(({ description, href, installer, title }) => (
        <li key={installer}>
          <ShowcasePreviewCard
            description={description}
            href={href}
            id={installer}
            title={title}
          />
        </li>
      ))}
    </ul>
  );
};
