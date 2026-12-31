import { getBlocks } from "@docs/lib/blocks-gallery";
import { BlockGallery } from "./block-gallery";

/** Server wrapper for the blocks index, used as an MDX component. */
export const BlocksGalleryPage = async () => (
  <BlockGallery blocks={await getBlocks()} />
);
