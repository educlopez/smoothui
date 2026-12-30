"use client";

import Badge from "@repo/smoothui/components/badge";
import Checkbox from "@repo/smoothui/components/checkbox";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import Empty from "@repo/smoothui/components/empty";
import Input from "@repo/smoothui/components/input";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import {
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsRoot,
  TabsTab,
} from "@repo/smoothui/components/tabs";
import Toaster, { toast } from "@repo/smoothui/components/toast";
import { cn } from "@repo/smoothui-utils";
import {
  Archive,
  FolderInput,
  Newspaper,
  PenLine,
  Search,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import { ComposeDialog } from "./compose-dialog";
import {
  countLabel,
  EDITOR,
  matchesQuery,
  PITCHES,
  type Pitch,
  type PitchOutgoing,
  type PitchStatus,
  STATUS_LABEL,
} from "./pitch-data";
import { PitchList, type PitchRemoval } from "./pitch-list";
import { PitchView, type ReplyDraft } from "./pitch-view";

const PANE_FADE = { duration: 0.2, ease: EASE_OUT };
const UNDO_MS = 8000;
const PARAGRAPH_BREAK = /\n{2,}/;

type PitchFilter = PitchStatus | "all";

const FILTERS: { label: string; value: PitchFilter }[] = [
  { label: "All", value: "all" },
  { label: STATUS_LABEL.new, value: "new" },
  { label: STATUS_LABEL.shortlisted, value: "shortlisted" },
  { label: STATUS_LABEL.waiting, value: "waiting" },
  { label: STATUS_LABEL.commissioned, value: "commissioned" },
];

export interface PitchesTemplateProps {
  className?: string;
  /** Which pitch is open first. Defaults to the newest one. */
  defaultPitchId?: string;
  /** Called when a pitch is opened, e.g. to mirror it into the URL. */
  onOpenPitch?: (id: string) => void;
  /** Called with every reply and every new message. */
  onSend?: (message: PitchOutgoing) => void;
  /**
   * Swap in your own pitches. The shape is `Pitch`. Read once, on mount: change
   * the template's `key` to load another set.
   */
  pitches?: Pitch[];
}

const byNewest = (list: Pitch[]) => [...list].sort((a, b) => b.order - a.order);

/**
 * A magazine's pitch desk: a filterable list, a reading pane with inline
 * replies, bulk actions with undo, and a compose dialog.
 *
 * There is no mail server behind it. Everything comes from `pitch-data.ts` and
 * every action changes local state. The layout follows the size of its
 * container, not of the window: from 56rem the list and the pitch sit
 * side by side, below that one replaces the other.
 */
const PitchesTemplate = ({
  className,
  pitches = PITCHES,
  defaultPitchId,
  onOpenPitch,
  onSend,
}: PitchesTemplateProps) => {
  const [items, setItems] = useState(() => byNewest(pitches));
  const [filter, setFilter] = useState<PitchFilter>("all");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(
    defaultPitchId ?? byNewest(pitches)[0]?.id ?? null,
  );
  // Only narrow containers use this: it swaps the list for the pitch.
  const [isReading, setIsReading] = useState(defaultPitchId !== undefined);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [drafts, setDrafts] = useState<Record<string, ReplyDraft>>({});
  const [isComposing, setIsComposing] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (filter === "all" || item.status === filter) &&
          matchesQuery(item, query),
      ),
    [filter, items, query],
  );
  const active = items.find((item) => item.id === activeId);
  const unread = items.filter((item) => item.unread).length;
  // A row hidden by a filter or a search is never part of a bulk action.
  const selectedIds = visible
    .filter((item) => selected.has(item.id))
    .map((item) => item.id);
  const isSelecting = selectedIds.length > 0;

  const countOf = (value: PitchFilter) =>
    value === "all"
      ? items.length
      : items.filter((item) => item.status === value).length;

  /** Runs after React has painted the pane that focus is moving to. */
  const focusRow = (id?: string) =>
    requestAnimationFrame(() => {
      const list = listRef.current;
      const row = id
        ? list?.querySelector<HTMLElement>(`[data-pitch="${CSS.escape(id)}"]`)
        : null;
      (row ?? list)?.focus();
    });

  const open = (id: string) => {
    setActiveId(id);
    setIsReading(true);
    setItems((current) =>
      current.map((item) =>
        item.id === id && item.unread ? { ...item, unread: false } : item,
      ),
    );
    onOpenPitch?.(id);
    // The list is gone on a narrow layout, so focus follows into the thread. An
    // unfinished reply takes focus itself, and keeps it.
    requestAnimationFrame(() => {
      if (listRef.current?.offsetParent === null && !drafts[id]) {
        headingRef.current?.focus();
      }
    });
  };

  const back = () => {
    setIsReading(false);
    focusRow(activeId ?? undefined);
  };

  const restore = (removed: Pitch[]) =>
    setItems((current) => {
      const known = new Set(current.map((item) => item.id));
      return byNewest([
        ...current,
        ...removed.filter((item) => !known.has(item.id)),
      ]);
    });

  const remove = (ids: string[], removal: PitchRemoval) => {
    const gone = new Set(ids);
    const removed = items.filter((item) => gone.has(item.id));
    const removedActive = activeId !== null && gone.has(activeId);
    // The next row down takes over, or the one above when it was the last.
    const at = visible.findIndex((item) => gone.has(item.id));
    const next =
      visible.slice(at).find((item) => !gone.has(item.id)) ??
      visible.slice(0, Math.max(at, 0)).at(-1);

    setItems((current) => current.filter((item) => !gone.has(item.id)));
    setSelected(new Set([...selected].filter((id) => !gone.has(id))));
    if (removedActive) {
      setActiveId(next?.id ?? null);
      setIsReading(false);
    }
    focusRow(next?.id);

    const toastId = toast(
      `${removed.length === 1 ? "Pitch" : countLabel(removed.length)} ${removal}`,
      {
        actionProps: {
          children: "Undo",
          onClick: () => {
            restore(removed);
            if (removedActive) {
              setActiveId(activeId);
            }
            toast.close(toastId);
          },
        },
        timeout: UNDO_MS,
      },
    );
  };

  const move = (ids: string[], status: PitchStatus) => {
    const moving = new Set(ids);
    setItems((current) =>
      current.map((item) => (moving.has(item.id) ? { ...item, status } : item)),
    );
    setSelected(new Set());
    toast(
      `${ids.length === 1 ? "Pitch" : countLabel(ids.length)} moved to ${STATUS_LABEL[status]}`,
    );
  };

  const setDraft = (id: string, draft: ReplyDraft | null) =>
    setDrafts((current) => {
      const { [id]: _previous, ...rest } = current;
      return draft ? { ...rest, [id]: draft } : rest;
    });

  const sendReply = (pitch: Pitch, draft: ReplyDraft, to: string[]) => {
    setItems((current) =>
      current.map((item) =>
        item.id === pitch.id
          ? {
              ...item,
              messages: [
                ...item.messages,
                {
                  attachments: draft.attachments.map((name) => ({ name })),
                  body: draft.body.trim().split(PARAGRAPH_BREAK),
                  from: EDITOR,
                  id: `${item.id}-${item.messages.length + 1}`,
                  outgoing: true,
                  time: "Just now",
                },
              ],
            }
          : item,
      ),
    );
    setDraft(pitch.id, null);
    onSend?.({
      attachments: draft.attachments,
      bcc: [],
      body: draft.body.trim(),
      cc: [],
      pitchId: pitch.id,
      subject: `Re: ${pitch.subject}`,
      to,
    });
    toast.success("Reply sent");
  };

  const moveItems: DropdownMenuItemConfig[] = FILTERS.flatMap(
    ({ label, value }) =>
      value === "all"
        ? []
        : [{ key: value, label, onSelect: () => move(selectedIds, value) }],
  );

  return (
    <Toaster>
      <div
        className={cn(
          "@container flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground",
          className,
        )}
      >
        <div
          className={cn(
            "@4xl:flex min-h-0 @4xl:w-[26rem] w-full @4xl:shrink-0 flex-col @4xl:border-border @4xl:border-r",
            isReading && active ? "hidden" : "flex",
          )}
        >
          <header className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-3">
            <div className="flex min-h-10 items-center gap-2">
              <h1 className="font-semibold text-2xl tracking-tight">Pitches</h1>
              {unread > 0 ? (
                <Badge variant="secondary">{unread} unread</Badge>
              ) : null}
              <SmoothButton
                className="ml-auto"
                onClick={() => setIsComposing(true)}
                type="button"
                variant="candy"
              >
                <PenLine aria-hidden="true" />
                Write
              </SmoothButton>
            </div>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                size={14}
              />
              <Input
                aria-label="Search pitches"
                className="pl-8"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                type="search"
                value={query}
              />
            </div>
          </header>

          {/* The bulk bar takes the tabs' place, so the list never jumps. */}
          <div className="relative shrink-0">
            <TabsRoot
              className={cn("state-transition", isSelecting && "opacity-0")}
              inert={isSelecting}
              onValueChange={(value) => setFilter(value as PitchFilter)}
              value={filter}
            >
              <div className="overflow-x-auto [scrollbar-width:none]">
                <TabsList className="min-w-max px-2" variant="underline">
                  {FILTERS.map((item) => (
                    <TabsTab
                      className="gap-1.5 px-2"
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                      <span className="font-normal text-muted-foreground tabular-nums">
                        {countOf(item.value)}
                      </span>
                    </TabsTab>
                  ))}
                  <TabsIndicator />
                </TabsList>
              </div>
              {/* One panel, whatever the tab: the list below is its content. */}
              <TabsPanel className="p-0" value={filter} />
            </TabsRoot>
            <AnimatePresence initial={false}>
              {isSelecting ? (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute inset-0 flex items-center gap-1 border-border border-b bg-primary pr-2 pl-5 text-primary-foreground"
                  exit={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                  }
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                  key="bulk"
                  transition={shouldReduceMotion ? DURATION_INSTANT : PANE_FADE}
                >
                  <Checkbox
                    aria-label="Select all pitches"
                    checked={selectedIds.length === visible.length}
                    indeterminate={selectedIds.length < visible.length}
                    onCheckedChange={(checked: boolean) =>
                      setSelected(
                        new Set(checked ? visible.map((item) => item.id) : []),
                      )
                    }
                  />
                  <span
                    className="mr-auto pl-2 font-medium text-sm tabular-nums"
                    role="status"
                  >
                    {selectedIds.length} selected
                  </span>
                  <SmoothButton
                    aria-label="Archive selected"
                    onClick={() => remove(selectedIds, "archived")}
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  >
                    <Archive aria-hidden="true" />
                  </SmoothButton>
                  <DropdownMenu align="end" items={moveItems}>
                    <SmoothButton
                      aria-label="Move selected"
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <FolderInput aria-hidden="true" />
                    </SmoothButton>
                  </DropdownMenu>
                  <SmoothButton
                    aria-label="Delete selected"
                    onClick={() => remove(selectedIds, "deleted")}
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden="true" />
                  </SmoothButton>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <div
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            ref={listRef}
            tabIndex={-1}
          >
            <PitchList
              activeId={activeId}
              pitches={visible}
              isSearching={query.trim() !== ""}
              onClearSearch={() => setQuery("")}
              onOpen={open}
              onRemove={remove}
              onToggle={(id, checked) =>
                setSelected((current) => {
                  const next = new Set(current);
                  if (checked) {
                    next.add(id);
                  } else {
                    next.delete(id);
                  }
                  return next;
                })
              }
              selected={selected}
            />
          </div>
        </div>

        <section
          aria-label="Pitch"
          className={cn(
            "@4xl:block min-h-0 min-w-0 flex-1 bg-card",
            isReading && active ? "block" : "hidden",
          )}
        >
          {active ? (
            <motion.div
              animate={{ opacity: 1 }}
              className="h-full"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              key={active.id}
              transition={shouldReduceMotion ? DURATION_INSTANT : PANE_FADE}
            >
              <PitchView
                pitch={active}
                draft={drafts[active.id] ?? null}
                headingRef={headingRef}
                onBack={back}
                onDraftChange={(draft) => setDraft(active.id, draft)}
                onMove={(status) => move([active.id], status)}
                onRemove={(removal) => remove([active.id], removal)}
                onSend={(draft, to) => sendReply(active, draft, to)}
              />
            </motion.div>
          ) : (
            <div className="grid h-full place-items-center">
              <Empty
                icon={<Newspaper aria-hidden="true" />}
                title="No pitch open"
              />
            </div>
          )}
        </section>

        <ComposeDialog
          onOpenChange={setIsComposing}
          onSend={(message) => {
            onSend?.(message);
            setIsComposing(false);
            toast.success("Message sent", {
              description: `To ${message.to.join(", ")}`,
            });
          }}
          open={isComposing}
        />
      </div>
    </Toaster>
  );
};

export default PitchesTemplate;
export type {
  Pitch,
  PitchAssistant,
  PitchAttachment,
  PitchContact,
  PitchMessage,
  PitchOutgoing,
  PitchStatus,
  PitchTiming,
} from "./pitch-data";
