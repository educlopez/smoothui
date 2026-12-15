"use client";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import {
  Bookmark,
  Ellipsis,
  FolderInput,
  Link2,
  NotebookPen,
} from "lucide-react";
import { useState } from "react";

export default function GeniePopoverDemo() {
  const [detail, setDetail] = useState("Reference notes");
  return (
    <div className="flex min-h-64 w-full items-start justify-center pt-10">
      <div className="flex min-w-56 items-center justify-between gap-5 rounded-xl border border-border bg-card px-3 py-1.5">
        <p
          className="truncate font-medium text-foreground text-sm"
          role="status"
        >
          {detail}
        </p>
        <DropdownMenu
          align="end"
          reveal="genie"
          sideOffset={0}
          items={[
            {
              icon: <NotebookPen />,
              key: "select",
              label: "Select notes",
              onSelect: () => setDetail("Notes selected"),
            },
            {
              icon: <FolderInput />,
              key: "move",
              label: "Move to folder",
              onSelect: () => setDetail("Moved to folder"),
            },
            {
              icon: <Bookmark />,
              key: "pin",
              label: "Pin folder",
              onSelect: () => setDetail("Folder pinned"),
            },
            {
              icon: <Link2 />,
              key: "copy",
              label: "Copy link",
              onSelect: () => setDetail("Share link"),
            },
          ]}
        >
          <button
            aria-label="Folder actions"
            className="focus-ring state-transition grid size-10 place-items-center rounded-lg outline-none hover:bg-muted"
            type="button"
          >
            <Ellipsis aria-hidden="true" size={16} />
          </button>
        </DropdownMenu>
      </div>
    </div>
  );
}
