import FlowHint from "@repo/smoothui/components/flow-hint";
import { CalendarDays, CircleDot, Clock3, Settings2, Sun } from "lucide-react";
import Image from "next/image";
import { DEMO_CAST } from "./shared/demo-cast";

const items = [
  { icon: <Sun />, id: "today", label: "Today", shortcut: "1" },
  { icon: <Clock3 />, id: "tasks", label: "Tasks", shortcut: "2" },
  {
    icon: <CalendarDays />,
    id: "schedule",
    label: "Project calendar",
    shortcut: "3",
  },
  { icon: <CircleDot />, id: "focus", label: "Focus", shortcut: "4" },
  { icon: <Settings2 />, id: "settings", label: "Settings", shortcut: "5" },
  {
    icon: (
      <Image
        alt=""
        className="size-7 rounded-full border border-foreground/15 object-cover"
        data-flow-hint-avatar=""
        height={160}
        src={DEMO_CAST.diego.src}
        unoptimized
        width={160}
      />
    ),
    id: "profile",
    label: "Field Desk",
  },
];

export default function FlowHintDemo() {
  return (
    <div className="dark relative flex min-h-[min(22rem,100dvh)] w-full items-center overflow-hidden bg-[radial-gradient(ellipse_at_0%_85%,color-mix(in_oklch,var(--color-blue-ink)_61%,var(--color-smooth-100)),transparent_58%),linear-gradient(125deg,var(--color-smooth-300),color-mix(in_oklch,var(--color-blue-ink)_24%,var(--color-smooth-200)))] pl-[22%] text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[17%] border-foreground/16 border-l shadow-[-12px_0_30px_var(--color-btn-drop)]"
      />
      <FlowHint defaultSelected="today" items={items} />
    </div>
  );
}
