import type {
  SoundCollection,
  SoundCue,
} from "@repo/smoothui/components/interface-sounds";

export type DocsSoundCollection = SoundCollection | "foley" | "classic";

export const FOLEY_SAMPLES = {
  drag: "/sounds/foley/drag.wav",
  drop: "/sounds/foley/drop.wav",
  error: "/sounds/foley/error.wav",
  navigate: "/sounds/foley/navigate.wav",
  notification: "/sounds/foley/notification.wav",
  press: "/sounds/foley/press.wav",
  progress: "/sounds/foley/progress.wav",
  select: "/sounds/foley/select.wav",
  slide: "/sounds/foley/slide.wav",
  success: "/sounds/foley/success.wav",
  "toggle-off": "/sounds/foley/toggle-off.wav",
  "toggle-on": "/sounds/foley/toggle-on.wav",
} as const satisfies Record<SoundCue, string>;

export const FOLEY_WAVEFORMS = {
  drag: "M1 8v8 M4 5v14 M7 4v16 M10 4v16 M13 4v16 M16 3v18 M19 3v18 M22 2v20 M25 3v18 M28 2v20 M31 2v20 M34 4v16 M37 6v12 M40 7v10 M43 9v6 M46 10v4 M49 11v2 M52 11v2 M55 11v2 M58 11v2 M61 11v2 M64 11v2 M67 11v2 M70 11v2",
  press:
    "M1 2v20 M4 4v16 M7 3v18 M10 5v14 M13 6v12 M16 6v12 M19 7v10 M22 8v8 M25 8v8 M28 8v8 M31 8v8 M34 8v8 M37 8v8 M40 9v6 M43 9v6 M46 8v8 M49 9v6 M52 9v6 M55 9v6 M58 9v6 M61 9v6 M64 10v4 M67 11v2 M70 11v2",
  slide:
    "M1 6v12 M4 4v16 M7 4v16 M10 4v16 M13 5v14 M16 5v14 M19 5v14 M22 5v14 M25 4v16 M28 3v18 M31 3v18 M34 3v18 M37 3v18 M40 3v18 M43 3v18 M46 3v18 M49 3v18 M52 4v16 M55 3v18 M58 2v20 M61 3v18 M64 4v16 M67 6v12 M70 9v6",
  success:
    "M1 3v18 M4 3v18 M7 2v20 M10 3v18 M13 3v18 M16 3v18 M19 3v18 M22 2v20 M25 2v20 M28 3v18 M31 4v16 M34 6v12 M37 7v10 M40 7v10 M43 8v8 M46 8v8 M49 9v6 M52 9v6 M55 9v6 M58 9v6 M61 9v6 M64 9v6 M67 9v6 M70 9v6",
} as const;
