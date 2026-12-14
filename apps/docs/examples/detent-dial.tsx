import DetentDial from "@repo/smoothui/components/detent-dial";

const modes = [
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

export default function DetentDialDemo() {
  return <DetentDial defaultMode="balanced" modes={modes} />;
}
