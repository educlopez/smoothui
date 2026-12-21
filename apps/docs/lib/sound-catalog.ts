import { CLASSIC_SAMPLES, classicLegacy } from "@docs/lib/classic-sounds";
import {
  type DocsSoundCollection,
  FOLEY_SAMPLES,
} from "@docs/lib/foley-sounds";
import { getWaveform, type WaveformData } from "@docs/lib/sound-waveforms";
import {
  SOUND_CUES,
  SOUND_DETAILS,
  SOUND_VARIATION_RATES,
  type SoundCollection,
  type SoundCue,
} from "@repo/smoothui/components/interface-sounds";

const materials = {
  classic: [
    ["rocker", "Rocker"],
    ["rubber", "Rubber Dome"],
    ["relay", "Relay"],
  ],
  foley: [
    ["felt", "Felt Key"],
    ["ceramic", "Ceramic Key"],
    ["shutter", "Shutter"],
  ],
} as const;

interface SoundTake {
  file?: string;
  wave: WaveformData;
}

export interface CatalogSound {
  category: string;
  cue?: SoundCue;
  id: string;
  name: string;
  synth?: SoundCollection;
  takes: SoundTake[];
}

function bankCue(bank: DocsSoundCollection, cue: SoundCue): CatalogSound {
  const synth = bank === "classic" || bank === "foley" ? undefined : bank;
  const original = bank === "classic" ? classicLegacy[cue] : undefined;
  const path = bank === "classic" ? CLASSIC_SAMPLES[cue] : undefined;
  const base = bank === "foley" ? FOLEY_SAMPLES[cue] : path;
  const wave = getWaveform(`${bank}/${original?.[1] ?? cue}`);
  return {
    ...SOUND_DETAILS[cue],
    cue,
    id: cue,
    name: original?.[0] ?? SOUND_DETAILS[cue].name,
    synth,
    takes: SOUND_VARIATION_RATES.map((rate, index) => ({
      file:
        base &&
        (rate === 1
          ? base
          : `/sounds/variations/${bank}/${cue}-${index + 1}.wav`),
      wave: { bins: wave.bins, duration: Math.round(wave.duration / rate) },
    })),
  };
}

export function getCatalog(bank: DocsSoundCollection): CatalogSound[] {
  const common = SOUND_CUES.map((cue) => bankCue(bank, cue));
  if (bank !== "foley" && bank !== "classic") {
    return common;
  }
  const tactile = materials[bank].flatMap(([key, name]) =>
    (["down", "up"] as const).map((phase) => ({
      category: phase === "down" ? "Press" : "Release",
      id: `${key}-${phase}`,
      name: `${name} ${phase === "down" ? "Press" : "Release"}`,
      takes: ([1, 2] as const).map((take) => {
        const sample = `${key}-${phase}-${take}`;
        return {
          file: `/sounds/switches/${sample}.wav`,
          wave: getWaveform(`switches/${sample}`),
        };
      }),
    })),
  );
  return [...common, ...tactile];
}
