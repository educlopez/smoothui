"use client";

import ContextMenu, {
  type ContextMenuItemConfig,
} from "@repo/smoothui/components/context-menu";
import { FileText } from "lucide-react";

const items: ContextMenuItemConfig[] = [
  { key: "rename", label: "Rename", onSelect: () => undefined },
  { key: "duplicate", label: "Duplicate", onSelect: () => undefined },
  { key: "move", label: "Move to folder", onSelect: () => undefined },
  { key: "actions", label: "", separator: true },
  { key: "archive", label: "Archive", onSelect: () => undefined },
];

export default function ContextMenuDemo() {
  return (
    <ContextMenu items={items}>
      <button
        className="focus-ring flex min-h-10 items-center gap-2 rounded-lg bg-card px-3 text-foreground text-sm outline-none"
        type="button"
      >
        <FileText aria-hidden="true" size={16} /> Release notes.md
      </button>
    </ContextMenu>
  );
}
