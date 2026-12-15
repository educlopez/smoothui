"use client";

import ShaderTint, {
  type ShaderTintItem,
} from "@repo/smoothui/components/shader-tint";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const ITEMS: ShaderTintItem[] = (
  [
    {
      id: "smoothui",
      label: "SmoothUI",
      palette: ["#ff7a59", "#ff4fa3", "#8b5cf6"],
    },
    {
      id: "sparkbites",
      label: "Sparkbites",
      palette: ["#ffb020", "#ff5a36", "#e0368a"],
    },
    {
      id: "wingtics",
      label: "Wingtics",
      palette: ["#335cff", "#3fb6ff", "#7c5cff"],
    },
    {
      id: "diorama",
      label: "Diorama",
      palette: ["#2fd5a0", "#9be15d", "#3aa0ff"],
    },
  ] as const
).map(({ id, label, palette }) => ({
  id,
  label,
  mark: (
    // biome-ignore lint/performance/noImgElement: Unoptimized local SVG marks.
    <img
      alt=""
      className={
        id === "smoothui"
          ? "size-5 object-contain dark:invert"
          : "size-6 object-contain dark:invert"
      }
      draggable={false}
      height={32}
      src={`/shader-tint/${id}.svg`}
      width={32}
    />
  ),
  palette,
}));

const subscribeToMount = () => () => undefined;
const isMounted = () => true;
const isServer = () => false;

export default function ShaderTintDemo() {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeToMount, isMounted, isServer);
  return (
    <div className="grid min-h-64 place-items-center px-4">
      <ShaderTint dark={mounted && resolvedTheme === "dark"} items={ITEMS} />
    </div>
  );
}
