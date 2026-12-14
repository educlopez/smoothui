"use client";

import DockLedger, {
  type DockLedgerItem,
} from "@repo/smoothui/components/dock-ledger";
import {
  Archive,
  BookOpen,
  Compass,
  Heart,
  House,
  Lightbulb,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { useState } from "react";

const home = { icon: <House aria-hidden="true" />, id: "home", label: "Home" };
const explore = {
  icon: <Compass aria-hidden="true" />,
  id: "discover",
  label: "Discover",
};
const favorite = {
  icon: <Heart aria-hidden="true" />,
  id: "favorites",
  label: "Favorites",
};
const notebooks = {
  children: [
    {
      icon: <UserRound aria-hidden="true" />,
      id: "personal",
      label: "Personal",
    },
    { icon: <Archive aria-hidden="true" />, id: "work", label: "Work" },
    { icon: <Lightbulb aria-hidden="true" />, id: "ideas", label: "Ideas" },
  ],
  icon: <BookOpen aria-hidden="true" />,
  id: "notebooks",
  label: "Notebooks",
};
const settings = {
  children: [
    { icon: <UserRound aria-hidden="true" />, id: "profile", label: "Profile" },
    {
      icon: <SlidersHorizontal aria-hidden="true" />,
      id: "appearance",
      label: "Appearance",
    },
  ],
  icon: <SlidersHorizontal aria-hidden="true" />,
  id: "settings",
  label: "Settings",
};
const shortcuts = [home, explore, favorite, notebooks];
const menu = [...shortcuts, settings];

export default function DockLedgerDemo() {
  const [selected, setSelected] = useState<DockLedgerItem | null>(null);
  return (
    <div className="relative">
      <DockLedger shortcuts={shortcuts} menu={menu} onSelect={setSelected} />
      <span className="sr-only" role="status">
        {selected?.label}
      </span>
    </div>
  );
}
