"use client";

import Avatar from "@repo/smoothui/components/avatar";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import Empty from "@repo/smoothui/components/empty";
import Sidebar, {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@repo/smoothui/components/sidebar";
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
  ArchiveRestore,
  CalendarPlus,
  Flag,
  Mail,
  MailOpen,
  MessageCircleReply,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  UserRoundCheck,
  Wrench,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "../../lib/animation";
import { JobList } from "./job-list";
import { JobSheet } from "./job-sheet";
import { type JobDraft, type JobPanel, JobThread } from "./job-thread";
import { NewMessageDialog } from "./new-message-dialog";
import { ReplyAssistant } from "./reply-assistant";
import { type AssistantIntent, useAssistant } from "./use-assistant";
import {
  CREW,
  inView,
  JOBS,
  type Job,
  type JobFilters,
  type JobMessage,
  type JobView,
  MECHANIC,
  NO_FILTERS,
  selectThreads,
  VIEW_LABEL,
} from "./workshop-data";

/** Matches the `@7xl` container breakpoint, where the panel gets a column. */
const PANEL_COLUMN_WIDTH = 1280;
const EMPTY_DRAFT: JobDraft = { attachments: [], text: "" };
const PANE_FADE = { duration: 0.2, ease: EASE_OUT };

const VIEWS: { icon: ReactNode; id: JobView }[] = [
  { icon: <Wrench aria-hidden="true" />, id: "inbox" },
  { icon: <MessageCircleReply aria-hidden="true" />, id: "needs-reply" },
  { icon: <Mail aria-hidden="true" />, id: "unread" },
  { icon: <Pin aria-hidden="true" />, id: "pinned" },
  { icon: <Archive aria-hidden="true" />, id: "archived" },
];

const FOLLOW_UPS = ["tomorrow", "in 3 days", "next week"];

export interface WorkshopTemplateProps {
  className?: string;
  /** Which job is open first. Defaults to the most urgent one. */
  defaultJobId?: string;
  /**
   * Swap in your own jobs. The shape is `Job`. Read once, on mount: change the
   * template's `key` to load another set.
   */
  jobs?: Job[];
  /** Called when a job is opened. */
  onOpenJob?: (id: string) => void;
  /** Called with every message the mechanic sends. */
  onSend?: (message: {
    attachments: string[];
    text: string;
    jobId: string;
  }) => void;
}

/**
 * The front desk of a repair shop: open jobs in order of urgency, the
 * conversation with the rider, and a side panel with the job sheet and an
 * assistant that checks whether parts fit.
 *
 * There is no backend and no model. Riders, bikes and assistant answers are
 * fictional and live in `workshop-data.ts`. The layout follows its container:
 * one pane on a phone, list and thread from 56rem, a views rail from 72rem and
 * the panel as a column from 80rem (a sheet below that).
 */
const WorkshopTemplate = ({
  className,
  defaultJobId,
  onOpenJob,
  onSend,
  jobs: initialThreads = JOBS,
}: WorkshopTemplateProps) => {
  const [threads, setThreads] = useState(initialThreads);
  const [view, setView] = useState<JobView>("inbox");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<JobFilters>(NO_FILTERS);
  const [activeId, setActiveId] = useState<string | null>(
    defaultJobId ??
      selectThreads(initialThreads, "inbox", "", NO_FILTERS)[0]?.id ??
      null,
  );
  // Only narrow containers use this: it swaps the list for the thread.
  const [isReading, setIsReading] = useState(defaultJobId !== undefined);
  const [drafts, setDrafts] = useState<Record<string, JobDraft>>({});
  const [isRailCollapsed, setIsRailCollapsed] = useState(true);
  const [panel, setPanel] = useState<JobPanel>("sheet");
  const [isColumnOpen, setIsColumnOpen] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const eventId = useRef(0);
  const assistant = useAssistant();

  const visible = useMemo(
    () => selectThreads(threads, view, query, filters),
    [filters, query, threads, view],
  );
  const active = threads.find((thread) => thread.id === activeId);

  const update = (id: string, patch: Partial<Job>) =>
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id ? { ...thread, ...patch } : thread,
      ),
    );

  /** Adds a message or a timeline event, and any change that comes with it. */
  const append = (
    id: string,
    message: Omit<JobMessage, "id" | "time">,
    patch: Partial<Job> = {},
  ) => {
    eventId.current += 1;
    const added = {
      ...message,
      id: `${id}-new-${eventId.current}`,
      time: "Just now",
    };
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id
          ? { ...thread, ...patch, messages: [...thread.messages, added] }
          : thread,
      ),
    );
  };

  const newestOrder = () =>
    Math.max(0, ...threads.map((thread) => thread.order)) + 1;

  const open = (id: string) => {
    setActiveId(id);
    setIsReading(true);
    onOpenJob?.(id);
    // The list is gone on a narrow layout, so focus follows into the thread.
    requestAnimationFrame(() => {
      if (listRef.current?.offsetParent === null) {
        headingRef.current?.focus();
      }
    });
  };

  const back = () => {
    setIsReading(false);
    requestAnimationFrame(() =>
      (
        listRef.current?.querySelector<HTMLElement>("[aria-current]") ??
        listRef.current
      )?.focus(),
    );
  };

  const isWide = () =>
    (rootRef.current?.clientWidth ?? 0) >= PANEL_COLUMN_WIDTH;

  const togglePanel = (next: JobPanel) => {
    if (isWide()) {
      setIsColumnOpen(!(isColumnOpen && panel === next));
    } else {
      setIsSheetOpen(true);
    }
    setPanel(next);
  };

  const draftWithAssistant = (thread: Job) => {
    if (isWide()) {
      setIsColumnOpen(true);
    } else {
      setIsSheetOpen(true);
    }
    setPanel("assistant");
    assistant.ask(thread, "Draft a reply", "draft");
  };

  const setDraft = (id: string, draft: JobDraft) =>
    setDrafts((current) => ({ ...current, [id]: draft }));

  const send = (thread: Job) => {
    const draft = drafts[thread.id] ?? EMPTY_DRAFT;
    const text = draft.text.trim();
    if (!text) {
      return;
    }
    // Answering is what clears the flags. Opening a thread does not: a glance
    // should never hide a rider who is still waiting.
    append(
      thread.id,
      { attachments: draft.attachments, from: "shop", text },
      { archived: false, needsReply: false, order: newestOrder(), unread: 0 },
    );
    setDraft(thread.id, EMPTY_DRAFT);
    onSend?.({ attachments: draft.attachments, jobId: thread.id, text });
  };

  const toggleArchive = (thread: Job) => {
    append(
      thread.id,
      {
        from: "event",
        text: thread.archived ? "Reopened" : "Archived",
      },
      { archived: !thread.archived },
    );
    toast(
      thread.archived ? `${thread.name} reopened` : `${thread.name} archived`,
    );
  };

  const menuFor = (thread: Job): DropdownMenuItemConfig[] => [
    {
      icon:
        thread.unread > 0 ? (
          <MailOpen aria-hidden="true" size={14} />
        ) : (
          <Mail aria-hidden="true" size={14} />
        ),
      key: "read",
      label: thread.unread > 0 ? "Mark as read" : "Mark as unread",
      onSelect: () => update(thread.id, { unread: thread.unread > 0 ? 0 : 1 }),
    },
    {
      icon: <Pin aria-hidden="true" size={14} />,
      key: "pin",
      label: thread.pinned ? "Unpin" : "Pin",
      onSelect: () => update(thread.id, { pinned: !thread.pinned }),
    },
    {
      icon: <Flag aria-hidden="true" size={14} />,
      key: "urgent",
      label: thread.urgent ? "Clear urgent" : "Mark as urgent",
      onSelect: () => update(thread.id, { urgent: !thread.urgent }),
    },
    { key: "sep-1", label: "", separator: true },
    {
      children: CREW.map((member) => ({
        disabled: member === thread.assignee,
        key: member,
        label: member,
        onSelect: () =>
          append(
            thread.id,
            { from: "event", text: `Assigned to ${member}` },
            { assignee: member },
          ),
      })),
      icon: <UserRoundCheck aria-hidden="true" size={14} />,
      key: "assign",
      label: "Assign to",
    },
    {
      children: FOLLOW_UPS.map((when) => ({
        key: when,
        label: when[0].toUpperCase() + when.slice(1),
        onSelect: () => {
          append(thread.id, { from: "event", text: `Follow-up ${when}` });
          toast(`Follow-up with ${thread.name} set for ${when}`);
        },
      })),
      icon: <CalendarPlus aria-hidden="true" size={14} />,
      key: "follow-up",
      label: "Follow up",
    },
    { key: "sep-2", label: "", separator: true },
    {
      icon: thread.archived ? (
        <ArchiveRestore aria-hidden="true" size={14} />
      ) : (
        <Archive aria-hidden="true" size={14} />
      ),
      key: "archive",
      label: thread.archived ? "Reopen" : "Archive",
      onSelect: () => toggleArchive(thread),
    },
  ];

  const sidePanel = (thread: Job, onClose: () => void) => (
    <SidePanel
      assistant={
        <ReplyAssistant
          key={thread.id}
          live={assistant.live?.threadId === thread.id ? assistant.live : null}
          onAsk={(text: string, intent?: AssistantIntent) =>
            assistant.ask(thread, text, intent)
          }
          onDecide={(turnId, isAccepted) => {
            assistant.decide(thread.id, turnId, isAccepted);
            if (isAccepted) {
              append(thread.id, {
                from: "event",
                text: thread.assistant.plan.followUp,
              });
            }
          }}
          onStop={assistant.stop}
          onUseDraft={(text) => {
            setDraft(thread.id, {
              ...(drafts[thread.id] ?? EMPTY_DRAFT),
              text,
            });
            setIsSheetOpen(false);
          }}
          thread={thread}
          turns={assistant.turnsOf(thread.id)}
        />
      }
      onClose={onClose}
      onPanelChange={setPanel}
      panel={panel}
      thread={thread}
    />
  );

  return (
    <Toaster>
      <div
        className={cn(
          "@container relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground",
          className,
        )}
        ref={rootRef}
      >
        <div
          className="flex min-h-0 min-w-0 flex-1"
          // Focus stays inside the open sheet.
          inert={isSheetOpen}
        >
          <SidebarProvider
            collapsed={isRailCollapsed}
            onCollapsedChange={setIsRailCollapsed}
          >
            <Sidebar aria-label="Views" className="@6xl:flex hidden">
              <SidebarHeader className="h-[4.5rem]">
                <span
                  className={cn(
                    "mr-auto truncate pl-2 font-semibold",
                    isRailCollapsed && "hidden",
                  )}
                >
                  Switchback Cycles
                </span>
                <SidebarTrigger className="focus-ring outline-none">
                  {isRailCollapsed ? (
                    <PanelLeftOpen aria-hidden="true" size={16} />
                  ) : (
                    <PanelLeftClose aria-hidden="true" size={16} />
                  )}
                </SidebarTrigger>
              </SidebarHeader>
              <SidebarContent>
                <SidebarMenu aria-label="Views">
                  {VIEWS.map((item) => {
                    const count = threads.filter((thread) =>
                      inView(thread, item.id),
                    ).length;
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          active={item.id === view}
                          aria-label={`${VIEW_LABEL[item.id]}, ${count}`}
                          className="h-10"
                          icon={item.icon}
                          onClick={() => setView(item.id)}
                          title={
                            isRailCollapsed ? VIEW_LABEL[item.id] : undefined
                          }
                        >
                          {VIEW_LABEL[item.id]}
                        </SidebarMenuButton>
                        {isRailCollapsed || count === 0 ? null : (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground text-xs tabular-nums"
                          >
                            {count}
                          </span>
                        )}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarContent>
              <SidebarFooter className="border-t-0 pb-4">
                <div
                  className={cn(
                    "flex items-center gap-2 px-1",
                    isRailCollapsed && "justify-center px-0",
                  )}
                >
                  <Avatar
                    alt={MECHANIC.name}
                    fallback="R"
                    src={MECHANIC.avatar}
                  />
                  {isRailCollapsed ? null : (
                    <span className="truncate font-medium text-sm">
                      {MECHANIC.name}
                    </span>
                  )}
                </div>
              </SidebarFooter>
            </Sidebar>
          </SidebarProvider>

          <JobList
            activeId={activeId}
            className={cn(
              "@4xl:flex @4xl:w-[21rem] w-full @4xl:shrink-0 @4xl:border-border @4xl:border-r",
              isReading && active ? "hidden" : "flex",
            )}
            filters={filters}
            listRef={listRef}
            onCompose={() => setIsComposing(true)}
            onFiltersChange={setFilters}
            onOpen={open}
            onQueryChange={setQuery}
            onViewChange={setView}
            query={query}
            threads={visible}
            view={view}
          />

          <section
            aria-label="Conversation"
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
                <JobThread
                  draft={drafts[active.id] ?? EMPTY_DRAFT}
                  headingRef={headingRef}
                  menuItems={menuFor(active)}
                  onBack={back}
                  onDraftChange={(draft) => setDraft(active.id, draft)}
                  onDraftWithAssistant={() => draftWithAssistant(active)}
                  onMarkRead={() => update(active.id, { unread: 0 })}
                  onSend={() => send(active)}
                  onTogglePanel={togglePanel}
                  thread={active}
                />
              </motion.div>
            ) : (
              <div className="grid h-full place-items-center">
                <Empty title="No job open" />
              </div>
            )}
          </section>

          {active && isColumnOpen ? (
            <aside
              aria-label="Job details"
              className="@7xl:block hidden w-[23rem] shrink-0 border-border border-l"
            >
              {sidePanel(active, () => setIsColumnOpen(false))}
            </aside>
          ) : null}
        </div>

        <PanelSheet onClose={() => setIsSheetOpen(false)} open={isSheetOpen}>
          {active ? sidePanel(active, () => setIsSheetOpen(false)) : null}
        </PanelSheet>

        <NewMessageDialog
          onOpenChange={setIsComposing}
          onSend={({ jobId, text, stage }) => {
            append(
              jobId,
              { from: "shop", text },
              { archived: false, order: newestOrder(), stage },
            );
            onSend?.({ attachments: [], jobId, text });
            setIsComposing(false);
            // Land where the new message is, whatever was filtered before.
            setView("inbox");
            setQuery("");
            setFilters(NO_FILTERS);
            open(jobId);
          }}
          open={isComposing}
          threads={threads}
        />
      </div>
    </Toaster>
  );
};

const SidePanel = ({
  assistant,
  onClose,
  onPanelChange,
  panel,
  thread,
}: {
  assistant: ReactNode;
  onClose: () => void;
  onPanelChange: (panel: JobPanel) => void;
  panel: JobPanel;
  thread: Job;
}) => (
  <TabsRoot
    className="flex h-full min-h-0 flex-col"
    onValueChange={(value) => onPanelChange(value as JobPanel)}
    value={panel}
  >
    <div className="relative shrink-0">
      <TabsList className="h-16 items-stretch px-2 pr-12" variant="underline">
        <TabsTab value="sheet">Job sheet</TabsTab>
        <TabsTab value="assistant">Assistant</TabsTab>
        <TabsIndicator />
      </TabsList>
      <SmoothButton
        aria-label="Close panel"
        className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground"
        onClick={onClose}
        size="icon"
        type="button"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </SmoothButton>
    </div>
    <TabsPanel
      className="min-h-0 flex-1 overflow-y-auto p-0 text-foreground"
      value="sheet"
    >
      <JobSheet key={thread.id} thread={thread} />
    </TabsPanel>
    <TabsPanel className="min-h-0 flex-1 p-0 text-foreground" value="assistant">
      {assistant}
    </TabsPanel>
  </TabsRoot>
);

/** The panel where there is no room for a column: over the thread, modal. */
const PanelSheet = ({
  children,
  onClose,
  open,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
}) => {
  const shouldReduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      panelRef.current?.focus();
      return;
    }
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            animate={{ opacity: 1 }}
            aria-label="Close panel"
            className="absolute inset-0 z-20 cursor-default bg-foreground/20"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="panel-scrim"
            onClick={onClose}
            tabIndex={-1}
            transition={shouldReduceMotion ? DURATION_INSTANT : PANE_FADE}
            type="button"
          />
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            aria-label="Job details"
            aria-modal="true"
            className="absolute inset-y-0 right-0 z-30 w-[min(24rem,92%)] bg-background shadow-black/10 shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            key="panel-sheet"
            onKeyDown={onKeyDown}
            ref={panelRef}
            role="dialog"
            tabIndex={-1}
            transition={
              shouldReduceMotion
                ? DURATION_INSTANT
                : { ...SPRING_DEFAULT, bounce: 0 }
            }
          >
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
};

export default WorkshopTemplate;
export type { Job, JobMessage, JobView } from "./workshop-data";
