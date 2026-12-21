"use client";

import MorphIcon, {
  type MorphIconVariant,
} from "@repo/smoothui/components/morph-icon";
import { useState } from "react";

const MorphIconScene = ({ variant }: { variant: MorphIconVariant }) => {
  const [active, setActive] = useState(false);

  return (
    <div className="flex items-center justify-center">
      <button
        aria-label={`Toggle ${variant} icon`}
        aria-pressed={active}
        className="focus-ring state-transition grid size-14 place-items-center rounded-xl border border-border bg-card text-muted-foreground outline-none hover:bg-primary aria-pressed:border-brand/40 aria-pressed:bg-brand/10 aria-pressed:text-brand-ink"
        onClick={() => setActive((value) => !value)}
        type="button"
      >
        <MorphIcon active={active} size={26} variant={variant} />
      </button>
    </div>
  );
};

const SidebarDemo = () => <MorphIconScene variant="sidebar" />;
const ListDemo = () => <MorphIconScene variant="list" />;
const GridDemo = () => <MorphIconScene variant="grid" />;
const CompactDemo = () => <MorphIconScene variant="compact" />;
const MenuDemo = () => <MorphIconScene variant="menu" />;
const SearchDemo = () => <MorphIconScene variant="search" />;
const PlayDemo = () => <MorphIconScene variant="play" />;
const CheckDemo = () => <MorphIconScene variant="check" />;

export const demoScenes = {
  Check: CheckDemo,
  Compact: CompactDemo,
  Features: SidebarDemo,
  Grid: GridDemo,
  List: ListDemo,
  Menu: MenuDemo,
  Play: PlayDemo,
  Search: SearchDemo,
  Sidebar: SidebarDemo,
};

export default function MorphIconDemo() {
  return <SidebarDemo />;
}
