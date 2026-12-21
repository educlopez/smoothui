import DetentDial from "@repo/smoothui/components/detent-dial";

const modes = [
  {
    description: "A lightweight home for a new product.",
    id: "launch",
    label: "launch pages",
  },
  {
    description: "Show the product in motion.",
    id: "demo",
    label: "product demos",
  },
  {
    description: "Give every update a permanent home.",
    id: "release",
    label: "release notes",
  },
  {
    description: "Put patterns, tokens and guidance in one place.",
    id: "design",
    label: "design systems",
  },
  {
    description: "Help customers find an answer on their own.",
    id: "help",
    label: "help centers",
  },
  {
    description: "Tell the story behind the work.",
    id: "brand",
    label: "brand stories",
  },
];

const panelModes = [
  {
    description: "Answers directly from the current conversation.",
    id: "quick",
    label: "Quick",
    latency: "2 seconds",
    useCase: "Quick facts",
  },
  {
    description: "Checks the workspace notes before answering.",
    id: "balanced",
    label: "Balanced",
    latency: "8 seconds",
    useCase: "Everyday questions",
  },
  {
    description: "Compares sources and follows relevant details.",
    id: "deep",
    label: "Deep",
    latency: "40 seconds",
    useCase: "Complex questions",
  },
  {
    description: "Builds a longer answer with a source trail.",
    id: "research",
    label: "Research",
    latency: "A few minutes",
    useCase: "Long-form research",
  },
];

function Panel() {
  return <DetentDial defaultMode="balanced" modes={panelModes} />;
}

export default function DetentDialDemo() {
  return (
    <DetentDial
      defaultMode="demo"
      modes={modes}
      title="Make room for"
      variant="orbit"
    />
  );
}

export const demoScenes = { Orbit: DetentDialDemo, Panel };
