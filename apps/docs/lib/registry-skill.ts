import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import type { RegistryItem } from "shadcn/schema";

export const SKILL_ITEM_NAME = "skill";

// The SmoothUI skill: a SKILL.md installed into the user's project so AI
// assistants know how to install and extend SmoothUI correctly.
export const getSkill = cache(async (): Promise<RegistryItem> => {
  const skillPath = join(process.cwd(), "registry-assets", "SKILL.md");
  const [content, effects, transitions, materials] = await Promise.all([
    readFile(skillPath, "utf-8"),
    readFile(
      join(
        process.cwd(),
        "../../.agents/skills/smoothui-effect-craft/SKILL.md",
      ),
      "utf-8",
    ),
    readFile(
      join(
        process.cwd(),
        "../../.agents/skills/smoothui-transition-craft/SKILL.md",
      ),
      "utf-8",
    ),
    readFile(
      join(
        process.cwd(),
        "../../.agents/skills/smoothui-material-lab/SKILL.md",
      ),
      "utf-8",
    ),
  ]);

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    author: "Eduardo Calvo <edu@smoothui.dev>",
    description:
      "Teaches AI coding assistants how to install SmoothUI components, blocks, and themes, and how to follow SmoothUI animation conventions.",
    files: [
      {
        content,
        path: "SKILL.md",
        target: ".claude/skills/smoothui/SKILL.md",
        type: "registry:file",
      },
      {
        content: effects,
        path: "smoothui-effect-craft/SKILL.md",
        target: ".agents/skills/smoothui-effect-craft/SKILL.md",
        type: "registry:file",
      },
      {
        content: materials,
        path: "smoothui-material-lab/SKILL.md",
        target: ".agents/skills/smoothui-material-lab/SKILL.md",
        type: "registry:file",
      },
      {
        content: transitions,
        path: "smoothui-transition-craft/SKILL.md",
        target: ".agents/skills/smoothui-transition-craft/SKILL.md",
        type: "registry:file",
      },
    ],
    name: SKILL_ITEM_NAME,
    title: "SmoothUI Skill",
    type: "registry:item",
  };
});
