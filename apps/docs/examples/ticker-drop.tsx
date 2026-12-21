import TickerDrop from "@repo/smoothui/components/ticker-drop";

const series = [
  {
    id: "index",
    ink: "var(--color-foreground)",
    label: "Apple",
    logo: "/examples/ticker-drop/apple.svg",
    mark: "N",
    values: [
      0, 5, 3, 7, 10, 7, 4, 12, 11, 17, 14, 12, 17, 21, 17, 20, 16, 24, 29, 25,
      31, 34, 32, 39,
    ],
  },
  {
    id: "signal",
    ink: "var(--color-blue-ink)",
    label: "AMD",
    logo: "/examples/ticker-drop/amd.svg",
    mark: "S",
    values: [
      0, 2, 4, 2, 7, 5, 1, 6, 9, 7, 5, 11, 10, 15, 12, 8, 15, 17, 13, 16, 21,
      19, 23, 23.2,
    ],
  },
  {
    id: "canopy",
    ink: "var(--color-green-ink)",
    label: "NVIDIA",
    logo: "/examples/ticker-drop/nvidia.svg",
    mark: "C",
    values: [
      0, 7, 1, 4, 12, 9, 6, 15, 11, 21, 23, 17, 25, 29, 23, 27, 34, 30, 39, 35,
      41, 38, 47, 44,
    ],
  },
  {
    id: "orbit",
    ink: "var(--color-brand-ink)",
    label: "Netflix",
    logo: "/examples/ticker-drop/netflix.svg",
    mark: "O",
    values: [
      0, -5, 2, 5, 2, 9, 10, 5, 4, 10, 16, 19, 14, 18, 21, 19, 26, 22, 25, 27,
      32, 28, 30, 36,
    ],
  },
];

export default function TickerDropDemo() {
  return <TickerDrop series={series} />;
}
