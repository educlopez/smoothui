"use client";

import {
  METADATA_DESCRIPTION,
  METADATA_DETAILS,
  METADATA_SCENE,
} from "@docs/examples/shared/demo-fixtures";
import ImageMetadataPreview from "@repo/smoothui/components/image-metadata-preview";

const Example = () => (
  <div className="flex min-h-96 items-center justify-center">
    <ImageMetadataPreview
      alt={METADATA_SCENE.alt}
      description={METADATA_DESCRIPTION}
      filename={`${METADATA_SCENE.id}.webp`}
      imageSrc={`${METADATA_SCENE.src}?tr=w-800,f-auto`}
      metadata={METADATA_DETAILS}
    />
  </div>
);

export default Example;
