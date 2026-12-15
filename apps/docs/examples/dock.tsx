"use client";

import Dock, {
  type DockItem,
  type DockOrientation,
} from "@repo/smoothui/components/dock";
import { dockIcons } from "@smoothui/data/app-icons";
import Image from "next/image";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

const apps = dockIcons.slice(0, 5);
const orientations = [
  { label: "Horizontal", value: "horizontal" },
  { label: "Vertical", value: "vertical" },
];

export default function DockDemo() {
  const [selected, setSelected] = useState(apps[0]?.id);
  const [orientation, setOrientation] = useState<DockOrientation>("horizontal");

  const items: DockItem[] = apps.map((app) => ({
    active: app.id === selected,
    icon: (
      <Image
        alt=""
        className="size-full rounded-[22%]"
        draggable={false}
        height={128}
        src={`${app.src}?tr=w-128`}
        unoptimized
        width={128}
      />
    ),
    id: app.id,
    label: app.name,
    onSelect: () => setSelected(app.id),
  }));

  return (
    <div className="relative grid min-h-64 w-full place-items-center">
      <div className="grid justify-items-center gap-3">
        <Dock
          baseSize={42}
          distance={104}
          gap={9}
          items={items}
          magnification={1.42}
          orientation={orientation}
        />
        <p className="text-muted-foreground text-xs" role="status">
          {items.find((item) => item.id === selected)?.label}
        </p>
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Orientation"
          onChange={(event) =>
            setOrientation(
              event.currentTarget.value === "vertical"
                ? "vertical"
                : "horizontal"
            )
          }
          options={orientations}
          value={orientation}
        />
      </DemoOptionsPanel>
    </div>
  );
}
