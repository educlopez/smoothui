"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import Empty from "@repo/smoothui/components/empty";
import Input from "@repo/smoothui/components/input";
import Select from "@repo/smoothui/components/select";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import {
  Check,
  ListFilter,
  Paperclip,
  Pin,
  Search,
  SearchX,
  SquarePen,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { KeyboardEvent, RefObject } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";
import {
  type Job,
  type JobFilters,
  type JobView,
  latestMessage,
  NO_FILTERS,
  SERVICES,
  STAGES,
  VIEW_LABEL,
} from "./workshop-data";

const VIEW_OPTIONS = (
  ["inbox", "needs-reply", "unread", "pinned", "archived"] as const
).map((view) => ({ label: VIEW_LABEL[view], value: view }));

export interface JobListProps {
  activeId: string | null;
  className?: string;
  filters: JobFilters;
  listRef: RefObject<HTMLDivElement | null>;
  onCompose: () => void;
  onFiltersChange: (filters: JobFilters) => void;
  onOpen: (id: string) => void;
  onQueryChange: (query: string) => void;
  onViewChange: (view: JobView) => void;
  query: string;
  threads: Job[];
  view: JobView;
}

/** Up, Down, Home and End walk the rows. */
const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
  const list = event.currentTarget.closest("ul");
  const rows = [
    ...(list?.querySelectorAll<HTMLElement>("[data-thread]") ?? []),
  ];
  const at = rows.indexOf(event.currentTarget);
  const next: Record<string, number> = {
    ArrowDown: Math.min(at + 1, rows.length - 1),
    ArrowUp: Math.max(at - 1, 0),
    End: rows.length - 1,
    Home: 0,
  };
  if (at !== -1 && event.key in next) {
    event.preventDefault();
    rows[next[event.key]]?.focus();
  }
};

const mark = (isOn: boolean) =>
  isOn ? (
    <Check aria-label="Selected" size={16} />
  ) : (
    <span aria-hidden="true" className="block size-4" />
  );

export const JobList = ({
  activeId,
  className,
  filters,
  listRef,
  onCompose,
  onFiltersChange,
  onOpen,
  onQueryChange,
  onViewChange,
  query,
  threads,
  view,
}: JobListProps) => {
  const shouldReduceMotion = useReducedMotion();
  const patch = (next: Partial<JobFilters>) =>
    onFiltersChange({ ...filters, ...next });

  const chips = [
    filters.service && {
      label: filters.service,
      onRemove: () => patch({ service: null }),
    },
    filters.stage && {
      label: filters.stage,
      onRemove: () => patch({ stage: null }),
    },
    filters.attachmentsOnly && {
      label: "Has attachment",
      onRemove: () => patch({ attachmentsOnly: false }),
    },
  ].filter((chip) => typeof chip === "object" && chip !== null);

  const filterItems: DropdownMenuItemConfig[] = [
    { groupLabel: "Service", key: "shop", label: "" },
    ...SERVICES.map((service) => ({
      icon: mark(filters.service === service),
      key: service,
      label: service,
      onSelect: () =>
        patch({ service: filters.service === service ? null : service }),
    })),
    { key: "sep-1", label: "", separator: true },
    { groupLabel: "Stage", key: "stage", label: "" },
    ...STAGES.map((stage) => ({
      icon: mark(filters.stage === stage),
      key: stage,
      label: stage,
      onSelect: () => patch({ stage: filters.stage === stage ? null : stage }),
    })),
    { key: "sep-2", label: "", separator: true },
    {
      icon: mark(filters.attachmentsOnly),
      key: "attachments",
      label: "Has attachment",
      onSelect: () => patch({ attachmentsOnly: !filters.attachmentsOnly }),
    },
    { key: "sep-3", label: "", separator: true },
    { groupLabel: "Sort", key: "sort", label: "" },
    {
      icon: mark(filters.sort === "urgent"),
      key: "urgent",
      label: "Urgent first",
      onSelect: () => patch({ sort: "urgent" }),
    },
    {
      icon: mark(filters.sort === "newest"),
      key: "newest",
      label: "Newest first",
      onSelect: () => patch({ sort: "newest" }),
    },
  ];

  const isFiltering = chips.length > 0 || query.trim() !== "";

  return (
    <section
      aria-label="Jobs"
      className={cn("min-h-0 flex-col bg-background", className)}
    >
      <header className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-3">
        <div className="flex min-h-10 items-center gap-1">
          {/* The rail holds the views on a wide layout; here they fold into
              a select so a phone keeps them one tap away. */}
          <h1 className="mr-auto @6xl:block hidden font-semibold text-xl tracking-tight">
            {VIEW_LABEL[view]}
          </h1>
          <h1 className="sr-only @6xl:hidden">Workshop jobs</h1>
          <div className="mr-auto @6xl:hidden w-40">
            <Select
              aria-label="View"
              onValueChange={(value) => onViewChange(value as JobView)}
              options={VIEW_OPTIONS}
              value={view}
            />
          </div>
          <DropdownMenu align="end" items={filterItems}>
            <SmoothButton
              aria-label="Filter and sort"
              className="text-muted-foreground"
              size="icon"
              type="button"
              variant="ghost"
            >
              <ListFilter aria-hidden="true" />
            </SmoothButton>
          </DropdownMenu>
          <SmoothButton
            aria-label="New message"
            onClick={onCompose}
            size="icon"
            type="button"
            variant="candy"
          >
            <SquarePen aria-hidden="true" />
          </SmoothButton>
        </div>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            size={14}
          />
          <Input
            aria-label="Search jobs and messages"
            className="pl-8"
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search"
            type="search"
            value={query}
          />
        </div>
        {chips.length > 0 ? (
          <ul aria-label="Active filters" className="flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <li key={chip.label}>
                <SmoothButton
                  aria-label={`Remove filter ${chip.label}`}
                  onClick={chip.onRemove}
                  size="xs"
                  type="button"
                  variant="soft"
                >
                  {chip.label}
                  <X aria-hidden="true" />
                </SmoothButton>
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        ref={listRef}
        tabIndex={-1}
      >
        {threads.length === 0 ? (
          <Empty
            action={
              isFiltering ? (
                <SmoothButton
                  onClick={() => {
                    onQueryChange("");
                    onFiltersChange({ ...NO_FILTERS, sort: filters.sort });
                  }}
                  type="button"
                  variant="outline"
                >
                  Clear filters
                </SmoothButton>
              ) : null
            }
            className="m-auto py-16"
            icon={<SearchX aria-hidden="true" />}
            title={isFiltering ? "No jobs match" : "Nothing here"}
          />
        ) : (
          <ul
            aria-label="Open jobs"
            className="relative flex flex-col gap-0.5 px-2 pb-2"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {threads.map((thread) => {
                const isActive = thread.id === activeId;
                const latest = latestMessage(thread);
                return (
                  <motion.li
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    key={thread.id}
                    layout={shouldReduceMotion ? false : "position"}
                    transition={
                      shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT
                    }
                  >
                    <button
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "state-transition flex w-full gap-3 rounded-lg p-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/80 focus-visible:ring-inset",
                        isActive
                          ? "bg-foreground/[0.07]"
                          : "hover:bg-foreground/[0.03]",
                      )}
                      data-thread={thread.id}
                      onClick={() => onOpen(thread.id)}
                      onKeyDown={moveFocus}
                      type="button"
                    >
                      <Avatar
                        alt=""
                        fallback={thread.name.slice(0, 1)}
                        size="lg"
                        src={thread.avatar}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "min-w-0 truncate text-sm",
                              thread.unread > 0
                                ? "font-semibold"
                                : "font-medium",
                            )}
                          >
                            {thread.name}
                          </span>
                          {thread.pinned ? (
                            <Pin
                              aria-label="Pinned"
                              className="shrink-0 text-muted-foreground"
                              size={12}
                            />
                          ) : null}
                          <span className="ml-auto shrink-0 text-muted-foreground text-xs tabular-nums">
                            {latest?.time.replace("Today, ", "")}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-muted-foreground text-sm">
                          <span className="min-w-0 flex-1 truncate">
                            {latest?.from === "shop" ? "You: " : null}
                            {latest?.text}
                          </span>
                          {latest?.attachments?.length ? (
                            <Paperclip
                              aria-label="Has attachment"
                              className="shrink-0"
                              size={13}
                            />
                          ) : null}
                          {thread.unread > 0 ? (
                            <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-foreground px-1.5 font-medium text-background text-xs tabular-nums">
                              {thread.unread}
                              <span className="sr-only"> unread</span>
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-1.5">
                          {thread.urgent ? (
                            <Badge variant="destructive">Urgent</Badge>
                          ) : null}
                          {thread.needsReply && !thread.urgent ? (
                            <Badge variant="warning">Needs reply</Badge>
                          ) : null}
                          <Badge variant="outline">{thread.stage}</Badge>
                          <span className="truncate text-muted-foreground text-xs">
                            {thread.bike}
                          </span>
                        </span>
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
};

export default JobList;
