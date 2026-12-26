"use client";

import Kbd from "@repo/smoothui/components/kbd";

const FeaturesDemo = () => (
  <div className="flex items-center gap-2 p-8 text-muted-foreground text-sm">
    <span className="sr-only">Open command palette with Command + K</span>
    <span aria-hidden="true">Open command palette</span>
    <Kbd aria-hidden="true">⌘</Kbd>
    <Kbd aria-hidden="true">K</Kbd>
  </div>
);

const KeysDemo = () => (
  <div className="flex flex-wrap items-center gap-2 p-8">
    <span className="sr-only">Escape, Return, Shift, Option, Control</span>
    <Kbd aria-hidden="true">Esc</Kbd>
    <Kbd aria-hidden="true">↵</Kbd>
    <Kbd aria-hidden="true">⇧</Kbd>
    <Kbd aria-hidden="true">⌥</Kbd>
    <Kbd aria-hidden="true">⌃</Kbd>
  </div>
);

export const demoScenes = {
  Features: FeaturesDemo,
  Keys: KeysDemo,
};

export default function KbdDemo() {
  return <FeaturesDemo />;
}
