import { type CastImage, castAnimals, castPeople } from "@smoothui/data/cast";

function requireCast<T extends CastImage>(members: T[], id: string): T {
  const member = members.find((entry) => entry.id === id);
  if (!member) {
    throw new Error(`Missing demo cast member: ${id}`);
  }
  return member;
}

export const DEMO_CAST = {
  diego: requireCast(castPeople, "diego-ramos"),
  jun: requireCast(castPeople, "jun-park"),
  maple: requireCast(castAnimals, "maple-golden"),
  maya: requireCast(castPeople, "maya-solis"),
  zara: requireCast(castPeople, "zara-ndiaye"),
};
