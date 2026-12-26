"use client";

import Orb, { type OrbProps } from "@repo/smoothui/components/orb";

const PRESETS: Record<string, OrbProps> = {
  bloom: {
    aberration: 0.8,
    blobScale: 3,
    colors: ["#ff5aab", "#ffedf6"],
    inner: 0.38,
    rim: 1.3,
  },
  drop: {
    aberration: 0.2,
    blobScale: 2.4,
    colors: ["#a92f72", "#ffa1d0"],
    glow: 0.55,
    grain: 0.2,
    rim: 1.1,
    turbulence: 0.55,
    wobble: 0.8,
  },
  ember: {
    blobScale: 4.2,
    colors: ["#ed286e", "#ffc3d9"],
    flow: 0.85,
    inner: 0.7,
    rim: 0.6,
    shading: 0,
    specular: 0.1,
    turbulence: 0.6,
  },
  glass: {
    blobScale: 1.7,
    colors: ["#391129", "#d13987", "#ffa1d0", "#fff4fa"],
    contrast: 1.2,
    inner: 0.22,
    iridescence: 0.5,
    rim: 2,
    specular: 0.7,
  },
};

const PresetScene = ({ preset }: { preset: keyof typeof PRESETS }) => (
  <div
    aria-label={`Orb, ${preset} preset`}
    className="flex items-center justify-center"
    role="img"
  >
    <Orb {...PRESETS[preset]} size="min(280px, 86vw)" />
  </div>
);

const BloomDemo = () => <PresetScene preset="bloom" />;
const GlassDemo = () => <PresetScene preset="glass" />;
const EmberDemo = () => <PresetScene preset="ember" />;
const DropDemo = () => <PresetScene preset="drop" />;

export const demoScenes = {
  Bloom: BloomDemo,
  Drop: DropDemo,
  Ember: EmberDemo,
  Features: BloomDemo,
  Glass: GlassDemo,
};

export default function OrbDemo() {
  return <BloomDemo />;
}
