import PixelCascade from "@repo/smoothui/components/pixel-cascade";

const options = [
  {
    label: "Obsidian Glow",
    tone: "var(--color-foreground)",
    value: "obsidian",
  },
  { label: "Cobalt Haze", tone: "var(--color-info)", value: "cobalt" },
  { label: "Verdant Edge", tone: "var(--color-success)", value: "verdant" },
  { label: "Rose Quartz", tone: "var(--color-brand)", value: "rose" },
  { label: "Amber Dust", tone: "var(--color-warning)", value: "amber" },
];
export default function PixelCascadeDemo() {
  return (
    <div className="grid min-h-[min(22rem,100dvh)] w-full items-start justify-items-center pt-14">
      <PixelCascade options={options} />
    </div>
  );
}
