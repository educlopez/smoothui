import { natureScene, sceneById } from "@smoothui/data/scenes";

const natureArt = (id: string) => {
  const { alt, src } = natureScene(id);
  return { alt, src };
};

const eventArt = (id: string) => {
  const item = sceneById(id);
  if (!item) {
    throw new Error(`Missing event collection image: ${id}`);
  }
  return { alt: item.alt, src: item.src };
};

export const GALLERY_ART = {
  alpine: natureArt("alpine-dawn"),
  autumnPath: natureArt("autumn-path"),
  cinema: eventArt("open-air-cinema"),
  cloudForest: natureArt("cloud-forest"),
  coast: natureArt("volcanic-coast"),
  coastalCurve: natureArt("coastal-curve"),
  cove: natureArt("tidal-cove"),
  dawn: eventArt("dawn-patrol"),
  forest: natureArt("emerald-forest"),
  glacier: natureArt("glacial-lagoon"),
  glacierFace: natureArt("glacier-face"),
  goldenHeadland: natureArt("golden-headland"),
  goldenMeadow: natureArt("golden-meadow"),
  inkTide: natureArt("ink-tide"),
  mirroredPeak: natureArt("mirrored-peak"),
  mossWaterfall: natureArt("moss-waterfall"),
  poppyField: natureArt("poppy-field"),
  redEscarpment: natureArt("red-escarpment"),
  river: natureArt("turquoise-canyon"),
  roseIce: natureArt("rose-ice"),
  roseSlot: natureArt("rose-slot"),
  sandstoneWindow: natureArt("sandstone-window"),
  sapphireLake: natureArt("sapphire-lake"),
  shoreFoam: natureArt("shore-foam"),
  striatedDunes: natureArt("striated-dunes"),
  summit: natureArt("summit-clouds"),
  sunlitGrove: natureArt("sunlit-grove"),
  supper: eventArt("supper-club"),
  terraces: natureArt("emerald-terraces"),
  terracotta: natureArt("terracotta-dunes"),
  turquoiseFalls: natureArt("turquoise-falls"),
  waterfall: natureArt("mist-waterfall"),
  winter: natureArt("winter-river"),
  winterCascade: natureArt("winter-cascade"),
  yoga: eventArt("sunrise-yoga"),
} as const;

export type GalleryArtwork = keyof typeof GALLERY_ART;
