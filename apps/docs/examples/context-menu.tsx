"use client";

import ContextMenu, {
  type ContextMenuItemConfig,
} from "@repo/smoothui/components/context-menu";
import SmoothButton from "@repo/smoothui/components/smooth-button";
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
      <SmoothButton type="button" variant="outline">
        <FileText aria-hidden="true" size={16} /> Release notes.md
      </SmoothButton>
    </ContextMenu>
  );
}
