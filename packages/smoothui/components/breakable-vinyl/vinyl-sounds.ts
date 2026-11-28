/**
 * Record sounds, synthesised like the sticker ones: the cardboard sleeve
 * rustles when picked up and lands with a dull thud; the disc slides out of
 * its sleeve with a soft hiss and lands with a light plastic click. Drop
 * sounds scale with how fast the piece was let go.
 */

import {
  grain,
  type MaterialOutput,
  noiseFor,
} from "@repo/smoothui/components/peelable-sticker";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Drop strength from release speed (px/s), 0.25 to 1. */
const strengthOf = (speed: number) => clamp(0.25 + speed / 2400, 0.25, 1);

/** Card brushing card: a short low rustle with a little paper on top. */
export function createVinylSounds(synthOutput: MaterialOutput) {
  const playSleeveGrab = () => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const now = out.context.currentTime + 0.001;
    grain(out, {
      at: now,
      duration: 0.09,
      frequency: 1500,
      gain: 0.22,
      q: 0.7,
      type: "lowpass",
    });
    grain(out, {
      at: now + 0.012,
      duration: 0.05,
      frequency: 3200,
      gain: 0.07,
      q: 1,
    });
  };

  /** A cardboard sleeve landing flat: a dull low thud. */
  const playSleeveDrop = (speed = 0) => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const { context, master } = out;
    const level = strengthOf(speed);
    const at = context.currentTime + 0.001;
    grain(out, {
      at,
      duration: 0.035,
      frequency: 1800,
      gain: 0.35 * level,
      q: 0.7,
      type: "lowpass",
    });
    const thud = context.createOscillator();
    thud.frequency.setValueAtTime(115, at);
    thud.frequency.exponentialRampToValueAtTime(70, at + 0.05);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.5 * level, at + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
    thud.connect(amp).connect(master);
    thud.start(at);
    thud.stop(at + 0.14);
  };

  /** The disc sliding out of its paper inner sleeve: a falling soft hiss. */
  const playDiscOut = () => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const { context, master } = out;
    const now = context.currentTime;
    const duration = 0.24;
    const source = context.createBufferSource();
    source.buffer = noiseFor(context);
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(3800, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + duration);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(0.11, now + 0.03);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(amp).connect(master);
    source.start(now, Math.random(), duration + 0.02);
  };

  /** A vinyl disc set down: a light, bright plastic click with a short ring. */
  const playDiscDrop = (speed = 0) => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const { context, master } = out;
    const level = strengthOf(speed);
    const at = context.currentTime + 0.001;
    grain(out, {
      at,
      duration: 0.014,
      frequency: 4600,
      gain: 0.4 * level,
      q: 2.4,
    });
    const ring = context.createOscillator();
    ring.type = "triangle";
    ring.frequency.setValueAtTime(340, at);
    ring.frequency.exponentialRampToValueAtTime(220, at + 0.05);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.18 * level, at + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    ring.connect(amp).connect(master);
    ring.start(at);
    ring.stop(at + 0.09);
  };

  /** The disc clearing the sleeve: a short paper flick as the edge lets go. */
  const playDiscClear = () => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const now = out.context.currentTime + 0.001;
    grain(out, {
      at: now,
      duration: 0.03,
      frequency: 2600,
      gain: 0.2,
      q: 1.2,
    });
    grain(out, {
      at: now + 0.008,
      duration: 0.07,
      frequency: 1200,
      gain: 0.12,
      q: 0.7,
      type: "lowpass",
    });
  };

  /** Picking up a plastic handheld: a small hollow clack. */
  const playDiscBreak = () => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const { context, master } = out;
    const at = context.currentTime + 0.002;
    grain(out, {
      at,
      duration: 0.014,
      frequency: 3400,
      gain: 0.65,
      q: 3,
    });
    for (let i = 0; i < 9; i++) {
      grain(out, {
        at: at + 0.006 + i * (0.006 + Math.random() * 0.008),
        duration: 0.006 + Math.random() * 0.01,
        frequency: 2200 + Math.random() * 4200,
        gain: 0.18 + Math.random() * 0.3,
        q: 2 + Math.random() * 2,
      });
    }
    const knock = context.createOscillator();
    knock.type = "triangle";
    knock.frequency.setValueAtTime(190, at);
    knock.frequency.exponentialRampToValueAtTime(110, at + 0.05);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.3, at + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    knock.connect(amp).connect(master);
    knock.start(at);
    knock.stop(at + 0.11);
  };

  /** An app icon lifted out of its folder: a tiny dry plastic tick. */
  const playIconGrab = () => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const now = out.context.currentTime + 0.001;
    grain(out, {
      at: now,
      duration: 0.012,
      frequency: 4200,
      gain: 0.18,
      q: 1.6,
    });
    grain(out, {
      at: now + 0.006,
      duration: 0.04,
      frequency: 1600,
      gain: 0.08,
      q: 0.8,
      type: "lowpass",
    });
  };

  /** An app icon landing: a light hollow tap, firmer when thrown. */
  const playIconDrop = (speed = 0) => {
    const out = synthOutput();
    if (!out) {
      return;
    }
    const { context, master } = out;
    const level = strengthOf(speed);
    const at = context.currentTime + 0.001;
    grain(out, {
      at,
      duration: 0.016,
      frequency: 3000,
      gain: 0.22 * level,
      q: 1.2,
    });
    const tap = context.createOscillator();
    tap.type = "triangle";
    tap.frequency.setValueAtTime(520, at);
    tap.frequency.exponentialRampToValueAtTime(300, at + 0.04);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.22 * level, at + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    tap.connect(amp).connect(master);
    tap.start(at);
    tap.stop(at + 0.09);
  };

  return {
    playDiscBreak,
    playDiscClear,
    playDiscDrop,
    playDiscOut,
    playIconDrop,
    playIconGrab,
    playSleeveDrop,
    playSleeveGrab,
  };
}
