import { collectibleCard } from "@smoothui/data/scenes";

export const holographicFoilCard = {
  ...collectibleCard.front,
  height: 1212,
  reverse: collectibleCard.back.src,
  width: 868,
} as const;
