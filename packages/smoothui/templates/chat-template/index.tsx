"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  type ChatConversation,
  type ChatTurn,
  CONVERSATIONS,
} from "./chat-data";
import ChatSidebar from "./chat-sidebar";
import ChatThread from "./chat-thread";

const TITLE_LENGTH = 40;

const titleFrom = (turn: ChatTurn): string => {
  const text = turn.text ?? "New chat";
  return text.length > TITLE_LENGTH
    ? `${text.slice(0, TITLE_LENGTH).trimEnd()}…`
    : text;
};

/** No overshoot: a drawer that bounces past its edge reads as a bug. */
const DRAWER_SPRING = { bounce: 0, duration: 0.3, type: "spring" as const };
const SCRIM_FADE = { duration: 0.2 };

export interface ChatTemplateProps {
  className?: string;
  /** Swap in your own transcripts. The shape is `ChatConversation`. */
  conversations?: ChatConversation[];
  /** Which conversation opens first. Defaults to the newest one. */
  defaultConversationId?: string;
  /** Adds a Settings item to the account menu. */
  onOpenSettings?: () => void;
  /** Adds a Sign out item to the account menu. */
  onSignOut?: () => void;
}

/**
 * A full chat surface — sidebar, thread, composer — wired to a fixed script.
 *
 * There is no model behind it and no network call anywhere: every reply is
 * scripted in `chat-data.ts`. Point the composer at your own endpoint and the
 * rest of the template is already the product.
 */
const ChatTemplate = ({
  className,
  conversations: providedConversations = CONVERSATIONS,
  defaultConversationId,
  onOpenSettings,
  onSignOut,
}: ChatTemplateProps) => {
  // Transcripts live here, not in the thread, so what was sent is still there
  // after visiting another conversation. Only the chats written in are kept:
  // the rest come straight from the prop, so late or refreshed data shows up.
  const [written, setWritten] = useState<ChatConversation[]>([]);
  const conversations = [
    ...written.filter(
      ({ id }) => !providedConversations.some((provided) => provided.id === id),
    ),
    ...providedConversations.map(
      (provided) => written.find(({ id }) => id === provided.id) ?? provided,
    ),
  ];
  const newChats = useRef(0);
  const [activeId, setActiveId] = useState(
    defaultConversationId ?? providedConversations[0]?.id ?? "new-0",
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  // Narrow screens have no column for the list, so it arrives as a drawer.
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement>(null);
  // Whatever had focus when the drawer opened (the thread's menu button) gets
  // it back when the drawer closes.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isDrawerOpen) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        "button, [href], input, [tabindex]:not([tabindex='-1'])",
      );
      (firstFocusable ?? drawerRef.current)?.focus();
      return;
    }
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  }, [isDrawerOpen]);

  const closeOnEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      setIsDrawerOpen(false);
    }
  };

  const open = (id: string) => {
    setActiveId(id);
    setIsDrawerOpen(false);
  };

  /** A fresh id each time. The chat joins the list with its first message. */
  const startChat = () => {
    let id: string;
    do {
      newChats.current += 1;
      id = `new-${newChats.current}`;
    } while (conversations.some((conversation) => conversation.id === id));
    open(id);
  };

  const setTurns = (id: string, update: (turns: ChatTurn[]) => ChatTurn[]) =>
    setWritten((current) => {
      if (current.some((conversation) => conversation.id === id)) {
        return current.map((conversation) =>
          conversation.id === id
            ? { ...conversation, turns: update(conversation.turns) }
            : conversation,
        );
      }
      const provided = providedConversations.find(
        (conversation) => conversation.id === id,
      );
      if (provided) {
        return [...current, { ...provided, turns: update(provided.turns) }];
      }
      const turns = update([]);
      return turns.length === 0
        ? current
        : [
            { group: "Today", id, title: titleFrom(turns[0]), turns },
            ...current,
          ];
    });

  const active = conversations.find(
    (conversation) => conversation.id === activeId,
  );

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground",
        className,
      )}
    >
      {/* Collapses to an icon rail rather than disappearing, so navigation stays
          one click away. */}
      <ChatSidebar
        activeId={activeId}
        className="hidden md:flex"
        collapsed={!isSidebarOpen}
        conversations={conversations}
        onNewChat={startChat}
        onOpenSettings={onOpenSettings}
        onSelect={open}
        onSignOut={onSignOut}
        onToggleCollapsed={() => setIsSidebarOpen((isOpen) => !isOpen)}
      />

      {/* Below `md` the same list slides over the thread. Without it there is no
          way to change conversation on a phone, which is most of what a chat
          app's navigation is for.

          Both children are keyed: `AnimatePresence` tracks its direct children by
          key, and without one it never runs the enter or the exit — the panel
          just sat parked off-screen. */}
      <AnimatePresence>
        {isDrawerOpen ? (
          <>
            <motion.button
              animate={{ opacity: 1 }}
              aria-label="Close conversations"
              className="absolute inset-0 z-20 cursor-default bg-foreground/20 md:hidden"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="chat-drawer-scrim"
              onClick={() => setIsDrawerOpen(false)}
              // Pointer-only dismiss; keyboard users close with Escape or the
              // drawer's own collapse button.
              tabIndex={-1}
              transition={shouldReduceMotion ? { duration: 0 } : SCRIM_FADE}
              type="button"
            />
            {/* Reduced motion keeps the fade and drops the travel, rather than
                removing the transition altogether. */}
            <motion.div
              animate={{ opacity: 1, x: 0 }}
              aria-label="Conversations"
              aria-modal="true"
              className="absolute inset-y-0 left-0 z-30 flex outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:hidden"
              exit={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: "-100%" }
              }
              initial={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 1, x: "-100%" }
              }
              key="chat-drawer-panel"
              onKeyDown={closeOnEscape}
              ref={drawerRef}
              role="dialog"
              tabIndex={-1}
              transition={shouldReduceMotion ? SCRIM_FADE : DRAWER_SPRING}
            >
              <ChatSidebar
                activeId={activeId}
                className="h-full bg-background shadow-black/10 shadow-xl"
                collapsed={false}
                conversations={conversations}
                onNewChat={startChat}
                onOpenSettings={onOpenSettings}
                onSelect={open}
                onSignOut={onSignOut}
                onToggleCollapsed={() => setIsDrawerOpen(false)}
              />
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>

      {/* The thread is inert behind the open drawer, so focus and screen
          readers stay inside the dialog. */}
      <div className="flex min-h-0 min-w-0 flex-1" inert={isDrawerOpen}>
        <ChatThread
          key={activeId}
          onOpenSidebar={() => setIsDrawerOpen(true)}
          onTurnsChange={(update) => setTurns(activeId, update)}
          title={active?.title ?? "New chat"}
          turns={active?.turns ?? []}
        />
      </div>
    </div>
  );
};

export default ChatTemplate;
export type { ChatConversation, ChatTurn } from "./chat-data";
