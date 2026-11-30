export const SCENES = [
  {
    description: "A compact pill expands to show what’s playing.",
    gesture: "Press",
    slug: "dynamic-island",
    title: "Dynamic Island",
  },
  {
    description: "Pull out the record and break it into pieces.",
    gesture: "Drag",
    slug: "breakable-vinyl",
    title: "Breakable Vinyl",
  },
  {
    description: "Pick an option to confirm the agent’s next step.",
    gesture: "Choose",
    slug: "ai-approval",
    title: "AI Approval",
  },
] as const;

export type SceneSlug = (typeof SCENES)[number]["slug"];

export const sceneFor = (slug: string) =>
  SCENES.find((scene) => scene.slug === slug);
