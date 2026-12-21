export const SOUND_CUES = [
  "press",
  "select",
  "toggle-on",
  "toggle-off",
  "navigate",
  "success",
  "error",
  "drop",
  "drag",
  "slide",
  "notification",
  "progress",
] as const;
export type SoundCue = (typeof SOUND_CUES)[number];
export type SoundSampleBank = Partial<Record<SoundCue, string>>;

export const SOUND_VARIATION_RATES = [0.96, 1, 1.04] as const;

/** Draw from all available takes except the previous one. */
export function pickSoundVariation(count: number, previous?: number) {
  if (count < 2) {
    return 0;
  }
  if (previous === undefined || previous < 0 || previous >= count) {
    return Math.floor(Math.random() * count);
  }
  const index = Math.floor(Math.random() * (count - 1));
  return index < previous ? index : index + 1;
}

export const SOUND_COLLECTIONS = {
  arcade: {
    description: "Short pitched ticks and playful retro accents.",
    name: "Arcade",
  },
  glass: {
    description: "Clear, airy signals with a soft crystalline tail.",
    name: "Glass",
  },
  studio: {
    description: "Muted felt clicks and warm, rounded feedback.",
    name: "Studio",
  },
} as const;
export type SoundCollection = keyof typeof SOUND_COLLECTIONS;

export const SOUND_DETAILS: Record<
  SoundCue,
  { name: string; category: string }
> = {
  drag: { category: "Movement", name: "Drag" },
  drop: { category: "Movement", name: "Drop" },
  error: { category: "Feedback", name: "Error" },
  navigate: { category: "Navigation", name: "Navigate" },
  notification: { category: "Feedback", name: "Notification" },
  press: { category: "Actions", name: "Press" },
  progress: { category: "Feedback", name: "Progress" },
  select: { category: "Selection", name: "Select" },
  slide: { category: "Movement", name: "Slide" },
  success: { category: "Feedback", name: "Success" },
  "toggle-off": { category: "Selection", name: "Toggle off" },
  "toggle-on": { category: "Selection", name: "Toggle on" },
};

type Note = readonly [
  from: number,
  to: number,
  start: number,
  length: number,
  level: number,
];
const notes: Record<SoundCue, readonly Note[]> = {
  drag: [[175, 340, 0, 0.075, 0.14]],
  drop: [
    [210, 78, 0, 0.081, 0.24],
    [410, 195, 0.024, 0.049, 0.07],
  ],
  error: [
    [270, 245, 0, 0.091, 0.19],
    [205, 169, 0.071, 0.105, 0.14],
  ],
  navigate: [
    [300, 540, 0, 0.072, 0.14],
    [550, 610, 0.049, 0.046, 0.08],
  ],
  notification: [
    [520, 525, 0, 0.13, 0.15],
    [790, 785, 0.05, 0.16, 0.09],
  ],
  press: [[420, 230, 0, 0.045, 0.22]],
  progress: [[390, 590, 0, 0.075, 0.12]],
  select: [
    [550, 690, 0, 0.048, 0.19],
    [850, 795, 0.021, 0.037, 0.09],
  ],
  slide: [[245, 410, 0, 0.13, 0.12]],
  success: [
    [480, 480, 0, 0.084, 0.18],
    [610, 610, 0.055, 0.09, 0.16],
    [820, 820, 0.103, 0.114, 0.14],
  ],
  "toggle-off": [
    [610, 520, 0, 0.05, 0.15],
    [380, 280, 0.034, 0.064, 0.15],
  ],
  "toggle-on": [
    [400, 535, 0, 0.05, 0.16],
    [660, 840, 0.034, 0.068, 0.14],
  ],
};

interface Tone {
  overtone: number;
  pitch: number;
  surface: number;
  tail: number;
  wave: OscillatorType;
}
const tones: Record<SoundCollection, Tone> = {
  arcade: {
    overtone: 0.13,
    pitch: 1.04,
    surface: 0,
    tail: 0.89,
    wave: "triangle",
  },
  glass: {
    overtone: 0.24,
    pitch: 1.32,
    surface: 0.02,
    tail: 1.33,
    wave: "sine",
  },
  studio: { overtone: 0, pitch: 0.78, surface: 0.15, tail: 0.96, wave: "sine" },
};

export function isSoundCue(value: string | null): value is SoundCue {
  return SOUND_CUES.some((cue) => cue === value);
}

function tone(
  context: BaseAudioContext,
  target: AudioNode,
  at: number,
  note: Note,
  voice: Tone,
  partial = 1,
) {
  const [from, to, start, length, level] = note;
  const time = at + start;
  const end = time + length * voice.tail;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = voice.wave;
  oscillator.frequency.setValueAtTime(from * voice.pitch * partial, time);
  oscillator.frequency.exponentialRampToValueAtTime(
    to * voice.pitch * partial,
    end,
  );
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(
    level * (partial === 1 ? 1 : voice.overtone),
    time + 0.005,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(gain).connect(target);
  oscillator.start(time);
  oscillator.stop(end + 0.002);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}

function attack(
  context: BaseAudioContext,
  target: AudioNode,
  at: number,
  level: number,
) {
  const length = Math.round(context.sampleRate * 0.025);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const pixels = buffer.getChannelData(0);
  let seed = 1649;
  for (let i = 0; i < length; i += 1) {
    seed = (seed * 16_807) % 2_147_483_647;
    pixels[i] = (2 * (seed / 2_147_483_647) - 1) * (1 - i / length) ** 3;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 1400;
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(target);
  source.start(at);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}

function schedule(
  context: BaseAudioContext,
  target: AudioNode,
  collection: SoundCollection,
  cue: SoundCue,
  at: number,
  rate = 1,
) {
  const base = tones[collection];
  const voice = { ...base, pitch: base.pitch * rate };
  for (const [from, to, start, length, level] of notes[cue]) {
    const note: Note = [from, to, start / rate, length / rate, level];
    tone(context, target, at, note, voice);
    if (voice.overtone) {
      tone(context, target, at, note, voice, collection === "glass" ? 2.63 : 2);
    }
  }
  if (voice.surface) {
    attack(context, target, at, voice.surface);
  }
}

export function createSoundPlayer() {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let last = Number.NEGATIVE_INFINITY;
  const previous = new Map<string, number>();

  return {
    dispose() {
      output?.disconnect();
      output = undefined;
      context?.close().catch(() => undefined);
      context = undefined;
      last = Number.NEGATIVE_INFINITY;
    },
    play(
      collection: SoundCollection,
      cue: SoundCue,
      volume = 0.55,
      take?: number,
    ) {
      if (typeof AudioContext === "undefined" || volume <= 0) {
        return;
      }
      const time = performance.now();
      if (time - last < 65) {
        return;
      }
      try {
        context ??= new AudioContext();
        if (!output) {
          output = context.createGain();
          output.connect(context.destination);
        }
        if (context.state === "suspended") {
          context.resume().catch(() => undefined);
        }
        output.gain.value = Math.min(1, volume);
        const key = `${collection}/${cue}`;
        const next =
          take ??
          pickSoundVariation(SOUND_VARIATION_RATES.length, previous.get(key));
        previous.set(key, next);
        schedule(
          context,
          output,
          collection,
          cue,
          context.currentTime + 0.008,
          SOUND_VARIATION_RATES[next],
        );
        last = time;
      } catch {
        // Audio is an enhancement; unavailable output must not block the UI.
      }
    },
    stop() {
      output?.disconnect();
      output = undefined;
    },
  };
}

export async function renderSoundWav(
  collection: SoundCollection,
  cue: SoundCue,
  volume = 0.55,
  take = 1,
) {
  const sampleRate = 44_100;
  const rate = SOUND_VARIATION_RATES[take] ?? 1;
  const context = new OfflineAudioContext(
    1,
    Math.ceil((sampleRate * 0.36) / rate),
    sampleRate,
  );
  const gain = context.createGain();
  gain.gain.value = Math.max(0, Math.min(1, volume));
  gain.connect(context.destination);
  schedule(context, gain, collection, cue, 0.008, rate);
  const samples = (await context.startRendering()).getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  view.setUint32(0, 0x52_49_46_46);
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(8, 0x57_41_56_45);
  view.setUint32(12, 0x66_6d_74_20);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64_61_74_61);
  view.setUint32(40, samples.length * 2, true);
  for (const [i, sample] of samples.entries()) {
    view.setInt16(
      44 + i * 2,
      Math.round(Math.max(-1, Math.min(1, sample)) * 32_767),
      true,
    );
  }
  return new Blob([buffer], { type: "audio/wav" });
}
