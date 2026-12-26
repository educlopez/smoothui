"use client";

import { cn } from "@repo/smoothui-utils";
import { ChevronDown, Command, Globe } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface FolderTab {
  icon?: ReactNode;
  id: string;
  title: string;
}

export interface TabFoldersProps {
  children?: ReactNode;
  className?: string;
  onNavigate?: (id: string) => void;
  tabs: readonly FolderTab[];
}

interface Folder {
  collapsed: boolean;
  entries: string[];
  id: number;
  name: string;
}

const colors = [
  "bg-info/19 text-foreground",
  "bg-success/19 text-foreground",
  "bg-warning/22 text-foreground",
];

export default function TabFolders({
  tabs,
  children,
  className,
  onNavigate,
}: TabFoldersProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [active, setActive] = useState(tabs[0]?.id);
  const anchor = useRef(tabs[0]?.id);
  const reduced = useReducedMotion();
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.25, ease: EASE_OUT };
  const group = () => {
    const entries = tabs
      .filter(
        (tab) =>
          selected.includes(tab.id) &&
          !folders.some((f) => f.entries.includes(tab.id)),
      )
      .map((tab) => tab.id);
    if (!entries.length) {
      return;
    }
    setFolders((list) => [
      ...list,
      {
        collapsed: false,
        entries,
        id: list.length,
        name: tabs.find((tab) => tab.id === entries[0])?.title ?? "Group",
      },
    ]);
    setSelected([]);
  };
  const tabButton = (tab: FolderTab, nested = false) => (
    <motion.button
      aria-label={tab.title}
      aria-current={active === tab.id ? "page" : undefined}
      aria-pressed={selected.includes(tab.id)}
      className={cn(
        "focus-ring state-transition flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent text-left text-foreground text-xs outline-none hover:bg-primary",
        active === tab.id ? "bg-card px-2.5" : "min-w-11 px-2",
        selected.includes(tab.id) &&
          "border-brand-ink bg-brand/12 ring-1 ring-brand/30",
        nested && "bg-card/80",
      )}
      data-folder-tab={tab.id}
      key={tab.id}
      layout={reduced ? false : "position"}
      layoutId={reduced ? undefined : tab.id}
      onClick={(event) => {
        if (nested) {
          setActive(tab.id);
          onNavigate?.(tab.id);
        } else if (event.shiftKey) {
          const first = tabs.findIndex((entry) => entry.id === anchor.current);
          const last = tabs.findIndex((entry) => entry.id === tab.id);
          setSelected(
            tabs
              .slice(
                Math.min(first < 0 ? last : first, last),
                Math.max(first, last) + 1,
              )
              .filter(
                (entry) =>
                  !folders.some((folder) => folder.entries.includes(entry.id)),
              )
              .map((entry) => entry.id),
          );
        } else if (event.metaKey || event.ctrlKey) {
          anchor.current = tab.id;
          setSelected((before) =>
            before.includes(tab.id)
              ? before.filter((entry) => entry !== tab.id)
              : [...before, tab.id],
          );
        } else {
          anchor.current = tab.id;
          setSelected([]);
          setActive(tab.id);
          onNavigate?.(tab.id);
        }
      }}
      transition={transition}
      type="button"
    >
      <span
        aria-hidden="true"
        className="grid size-5 shrink-0 place-items-center rounded-sm bg-card text-foreground"
      >
        {tab.icon ?? <Globe className="size-3.5" />}
      </span>
      {active === tab.id && !nested ? (
        <span className="max-w-24 truncate">{tab.title}</span>
      ) : null}
    </motion.button>
  );
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Keyboard grouping belongs to the existing tab buttons.
    <section
      aria-label="Browser tabs"
      className={cn(
        "relative w-full max-w-[37rem] rounded-2xl border border-border bg-card",
        className,
      )}
      onKeyDown={(event) => {
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key.toLowerCase() === "g" &&
          selected.length
        ) {
          event.preventDefault();
          group();
        }
      }}
    >
      <LayoutGroup>
        <section
          className="flex items-center gap-1 overflow-x-auto rounded-t-2xl border-border border-b bg-muted/75 p-2"
          aria-label="Select tabs with Shift, Command or Control, then press Command or Control and G to group"
        >
          {tabs.map((tab) => {
            const folder = folders.find((entry) =>
              entry.entries.includes(tab.id),
            );
            if (!folder) {
              return tabButton(tab);
            }
            if (folder.entries[0] !== tab.id) {
              return null;
            }
            return (
              <motion.div
                className={cn(
                  "flex shrink-0 items-center gap-1 rounded-xl p-0.5",
                  colors[folder.id % colors.length],
                )}
                key={`group-${folder.id}`}
                layout={reduced ? false : "position"}
                transition={transition}
              >
                <button
                  aria-expanded={!folder.collapsed}
                  className="focus-ring flex h-10 shrink-0 items-center gap-1 rounded-lg px-2 font-medium text-xs outline-none"
                  data-tab-folder=""
                  onClick={() =>
                    setFolders((before) =>
                      before.map((entry) =>
                        entry.id === folder.id
                          ? { ...entry, collapsed: !entry.collapsed }
                          : entry,
                      ),
                    )
                  }
                  type="button"
                >
                  {folder.name}
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("size-3", folder.collapsed && "-rotate-90")}
                  />
                </button>
                <AnimatePresence initial={false} mode="popLayout">
                  {folder.collapsed ? null : (
                    <motion.div
                      animate={{ opacity: 1, scaleX: 1 }}
                      className="flex origin-left gap-0.5 overflow-hidden"
                      exit={{ opacity: 0, scaleX: 0.92 }}
                      initial={reduced ? false : { opacity: 0, scaleX: 0.92 }}
                      key="tabs"
                      transition={transition}
                    >
                      {folder.entries.flatMap((entry) => {
                        const match = tabs.find((item) => item.id === entry);
                        return match ? [tabButton(match, true)] : [];
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </section>
        <div className="pointer-events-none absolute inset-x-2 top-[3.875rem] z-20 grid place-items-center">
          <AnimatePresence initial={false}>
            {selected.length ? (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="overlay-surface pointer-events-auto z-20 flex w-max max-w-full items-center gap-2 rounded-(--sui-panel-radius) bg-popover px-2.5 py-0.5 text-popover-foreground text-xs"
                data-tab-selection=""
                exit={{ opacity: 0, y: reduced ? 0 : -5 }}
                initial={{ opacity: 0, y: reduced ? 0 : -5 }}
                transition={transition}
              >
                <div className="flex items-center gap-1.5" role="status">
                  <span className="relative grid w-4 place-items-center overflow-hidden font-semibold tabular-nums">
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: reduced ? 0 : -8 }}
                        initial={{ opacity: 0, y: reduced ? 0 : 8 }}
                        key={selected.length}
                        transition={transition}
                      >
                        {selected.length}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  {selected.length === 1 ? "tab selected" : "tabs selected"}
                </div>
                <button
                  className="focus-ring flex min-h-10 items-center gap-2 rounded-lg bg-primary px-2 text-primary-foreground outline-none hover:bg-muted"
                  onClick={group}
                  type="button"
                >
                  Group
                  <kbd
                    aria-label="Command or Control and G"
                    className="flex items-center gap-1 rounded-sm border border-border px-1 text-muted-foreground"
                  >
                    <Command aria-hidden="true" className="size-3" />G
                  </kbd>
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </LayoutGroup>
      {children}
    </section>
  );
}
