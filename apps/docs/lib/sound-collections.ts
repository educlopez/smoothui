import { SOUND_COLLECTIONS } from "@repo/smoothui/components/interface-sounds";

export const soundBanks = [
  "foley",
  "studio",
  "glass",
  "arcade",
  "classic",
] as const;

export const bankDetails = {
  ...SOUND_COLLECTIONS,
  classic: {
    description: "Warm desktop cues and mechanical controls.",
    name: "Classic",
  },
  foley: {
    description: "Soft-touch materials and close-miked gestures.",
    name: "Foley",
  },
};
