"use client";

import {
  DemoOptionSelect,
  DemoOptionsPanel,
} from "@docs/examples/demo-options";
import { cn } from "@repo/shadcn-ui/lib/utils";

/**
 * Headings that drive the demo via scroll but should not become picker options.
 * Features is the default scene; overview/meta sections stay in the prose.
 */
const HIDDEN_CHIP_SCENES = new Set([
  "default",
  "Features",
  "Variants",
  "Modes",
  "Examples",
  "Usage",
  "Installation",
  "Props",
  "Accessibility",
]);

export const chipScenesOf = (scenes: string[]): string[] =>
  scenes.filter((scene) => !HIDDEN_CHIP_SCENES.has(scene));

export interface SceneTabsProps {
  activeScene: string | null;
  className?: string;
  onSelect: (scene: string) => void;
  scenes: string[];
}

/**
 * Keep scene selection in the same dock as other demo controls.
 */
export const SceneTabs = ({
  scenes,
  activeScene,
  onSelect,
  className,
}: SceneTabsProps) => {
  const chips = chipScenesOf(scenes);
  if (chips.length < 2) {
    return null;
  }

  const active = activeScene && chips.includes(activeScene) ? activeScene : "";
  const hasDefault = scenes.includes("default");
  const options = chips.map((scene) => ({ label: scene, value: scene }));
  if (hasDefault) {
    options.unshift({ label: "Default", value: "default" });
  }

  return (
    <div
      className={cn(
        "absolute right-4 bottom-16 z-20 max-w-[calc(100%-2rem)] lg:bottom-6",
        className
      )}
    >
      <DemoOptionsPanel includeChildFrames label="Examples">
        <DemoOptionSelect
          label="Scene"
          onChange={(event) => onSelect(event.currentTarget.value)}
          options={options}
          value={active || (hasDefault ? "default" : (chips[0] ?? ""))}
        />
      </DemoOptionsPanel>
    </div>
  );
};
