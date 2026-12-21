import {
  SOUND_CUES,
  type SoundCue,
  type SoundSampleBank,
} from "@repo/smoothui/components/interface-sounds";

export const classicLegacy: Partial<
  Record<SoundCue, [name: string, key: string]>
> = {
  press: ["Button", "button"],
  success: ["Celebration", "celebration"],
  "toggle-off": ["Toggle off", "toggle_off"],
  "toggle-on": ["Toggle on", "toggle_on"],
};

export const CLASSIC_SAMPLES: SoundSampleBank = Object.fromEntries(
  SOUND_CUES.map((cue) => {
    const original = classicLegacy[cue];
    return [
      cue,
      original ? `/sounds/${original[1]}.wav` : `/sounds/classic/${cue}.wav`,
    ];
  }),
);
