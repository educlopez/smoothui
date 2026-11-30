import { getTemplates } from "@docs/lib/templates-gallery";

import { MediaCatalogue } from "./media-catalogue";

/** Server wrapper for the templates index, used as an MDX component. */
export const TemplatesGalleryPage = () => {
  const templates = getTemplates();
  return (
    <MediaCatalogue
      entries={templates.map(({ href, installer, title }) => ({
        href,
        slug: `template-${installer}`,
        title,
      }))}
    />
  );
};
