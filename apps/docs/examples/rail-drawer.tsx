import RailDrawer from "@repo/smoothui/components/rail-drawer";
import { Folders, Gauge, Layers2, Settings2 } from "lucide-react";

const items = [
  {
    icon: <Gauge />,
    label: "Overview",
    pages: ["Workspace", "Activity", "Reports"],
  },
  {
    icon: <Folders />,
    label: "Projects",
    pages: ["All projects", "Recent work", "Archives"],
  },
  {
    icon: <Layers2 />,
    label: "Library",
    pages: ["Collections", "Photos", "Templates", "Shared with me"],
  },
  {
    icon: <Settings2 />,
    label: "Settings",
    pages: ["Preferences", "Team", "Connections"],
  },
];
export default function RailDrawerDemo() {
  return (
    <div className="grid min-h-[min(22rem,100dvh)] w-full place-items-center px-4 py-5">
      <RailDrawer items={items} />
    </div>
  );
}
