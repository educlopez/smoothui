import { landscapes, type Scene, sceneById } from "@smoothui/data/scenes";

function landscape(id: string): Scene {
  const asset = sceneById(id);
  if (!(asset && landscapes.some((scene) => scene.id === id))) {
    throw new Error(`Landing background must be a catalog landscape: ${id}`);
  }
  return asset;
}

export const testimonialPosterLandscapes = {
  first: landscape("alpine-dawn"),
  second: landscape("tidal-cove"),
};
