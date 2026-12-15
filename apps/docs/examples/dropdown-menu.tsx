"use client";

import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import ReferenceScene from "./genie-popover";

const items: DropdownMenuItemConfig[] = [
  {
    key: "profile",
    label: "Profile",
    onSelect: () => undefined,
    shortcut: "\u2318P",
  },
  {
    key: "settings",
    label: "Settings",
    onSelect: () => undefined,
    shortcut: "\u2318,",
  },
  { key: "sep-1", label: "", separator: true },
  {
    children: [
      { key: "invite", label: "Invite Members", onSelect: () => undefined },
      { key: "manage", label: "Manage Team", onSelect: () => undefined },
    ],
    key: "team",
    label: "Team",
  },
  { key: "sep-2", label: "", separator: true },
  {
    key: "logout",
    label: "Log Out",
    onSelect: () => undefined,
    shortcut: "\u2318Q",
    variant: "destructive",
  },
];

export default function DropdownMenuDemo() {
  return (
    <div className="flex w-full items-center justify-center p-8">
      <DropdownMenu items={items}>
        <SmoothButton type="button" variant="outline">
          Open Menu
        </SmoothButton>
      </DropdownMenu>
    </div>
  );
}

export const demoScenes = { "Genie reveal": ReferenceScene };
