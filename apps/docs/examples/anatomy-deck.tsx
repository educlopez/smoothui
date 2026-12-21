import AnatomyDeck from "@repo/smoothui/components/anatomy-deck";
import { BookOpen, Check, Clock3 } from "lucide-react";

const parts = [
  {
    content: (
      <div className="size-full rounded-lg border border-input border-dashed bg-muted" />
    ),
    id: "surface",
    label: "Surface",
  },
  {
    content: (
      <div className="grid gap-2 text-muted-foreground text-xs">
        <span>Design system</span>
        <span>Component library</span>
        <span>Review queue</span>
      </div>
    ),
    id: "metadata",
    label: "Metadata",
  },
  {
    content: (
      <div className="grid gap-1">
        <p className="pb-0.5 font-semibold text-xs">Build report</p>
        <p className="flex items-center gap-1.5 font-medium text-xs">
          <BookOpen aria-hidden="true" className="size-3 text-info" /> Docs{" "}
          <Check aria-hidden="true" className="ml-auto size-3 text-green-ink" />
        </p>
        <p className="flex items-center gap-1.5 font-medium text-xs">
          <Clock3 aria-hidden="true" className="size-3 text-brand" /> Review
        </p>
      </div>
    ),
    id: "content",
    label: "Status rows",
  },
];
export default function AnatomyDeckDemo() {
  return <AnatomyDeck parts={parts} />;
}
