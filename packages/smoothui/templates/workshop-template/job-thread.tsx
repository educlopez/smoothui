"use client";

import AILoader from "@repo/smoothui/components/ai-loader";
import AIPromptInput from "@repo/smoothui/components/ai-prompt-input";
import AIResponse from "@repo/smoothui/components/ai-response";
import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import {
  ArrowLeft,
  ClipboardCheck,
  FileText,
  ImageIcon,
  MoreHorizontal,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ChangeEvent,
  Fragment,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";
import { useReveal } from "./use-assistant";
import { type Job, type JobMessage, messageCount } from "./workshop-data";

const IMAGE_FILE = /\.(?:avif|gif|jpe?g|png|webp)$/i;

export type JobPanel = "assistant" | "sheet";

export interface JobDraft {
  attachments: string[];
  text: string;
}

export interface JobThreadProps {
  draft: JobDraft;
  headingRef: RefObject<HTMLHeadingElement | null>;
  menuItems: DropdownMenuItemConfig[];
  onBack: () => void;
  onDraftChange: (draft: JobDraft) => void;
  /** Opens the assistant and asks it for a reply. */
  onDraftWithAssistant: () => void;
  onMarkRead: () => void;
  onSend: () => void;
  onTogglePanel: (panel: JobPanel) => void;
  thread: Job;
}

export const JobThread = ({
  draft,
  headingRef,
  menuItems,
  onBack,
  onDraftChange,
  onDraftWithAssistant,
  onMarkRead,
  onSend,
  onTogglePanel,
  thread,
}: JobThreadProps) => {
  const scrollRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isFirstPaint = useRef(true);
  const shouldReduceMotion = useReducedMotion();
  const count = thread.messages.length;
  const firstUnread = thread.unread > 0 ? count - thread.unread : -1;

  // Opens on the latest message, without a visible scroll.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }, []);

  // Then follows new ones as they are added.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a message is added
  useEffect(() => {
    if (isFirstPaint.current) {
      isFirstPaint.current = false;
      return;
    }
    scrollRef.current?.scrollTo?.({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      top: scrollRef.current.scrollHeight,
    });
  }, [count]);

  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    const names = [...(event.target.files ?? [])].map((file) => file.name);
    onDraftChange({
      ...draft,
      attachments: [...new Set([...draft.attachments, ...names])],
    });
    event.target.value = "";
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex min-h-16 shrink-0 items-center gap-3 border-border border-b @4xl:px-4 px-3 py-2">
        <SmoothButton
          aria-label="Back to jobs"
          className="-mr-2 @4xl:hidden text-muted-foreground"
          onClick={onBack}
          size="icon"
          type="button"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
        </SmoothButton>
        <Avatar
          alt=""
          fallback={thread.name.slice(0, 1)}
          size="lg"
          src={thread.avatar}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2
              className="focus-ring truncate rounded-sm font-semibold outline-none"
              ref={headingRef}
              tabIndex={-1}
            >
              {thread.name}
            </h2>
            {thread.urgent ? <Badge variant="destructive">Urgent</Badge> : null}
          </div>
          <p className="truncate text-muted-foreground text-sm">
            {thread.bike} · {thread.ticket}
          </p>
        </div>
        <div className="flex shrink-0">
          <SmoothButton
            aria-label="Job sheet"
            className="text-muted-foreground"
            onClick={() => onTogglePanel("sheet")}
            size="icon"
            type="button"
            variant="ghost"
          >
            <ClipboardCheck aria-hidden="true" />
          </SmoothButton>
          <SmoothButton
            aria-label="Reply assistant"
            className="text-muted-foreground"
            onClick={() => onTogglePanel("assistant")}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Sparkles aria-hidden="true" />
          </SmoothButton>
          <DropdownMenu align="end" items={menuItems}>
            <SmoothButton
              aria-label="More actions"
              className="text-muted-foreground"
              size="icon"
              type="button"
              variant="ghost"
            >
              <MoreHorizontal aria-hidden="true" />
            </SmoothButton>
          </DropdownMenu>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {thread.unread > 1 ? (
          <CatchUp
            count={thread.unread}
            key="catch-up"
            onDraft={onDraftWithAssistant}
            onMarkRead={onMarkRead}
            summary={thread.assistant.summary}
          />
        ) : null}
      </AnimatePresence>

      <section
        aria-label="Messages"
        className="min-h-0 flex-1 overflow-y-auto"
        ref={scrollRef}
        // Scrollable text with nothing focusable inside needs its own stop.
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard scrolling
        tabIndex={0}
      >
        <ol className="mx-auto flex min-h-full max-w-2xl flex-col justify-end gap-4 px-4 py-6">
          {thread.messages.map((message, index) => (
            <Fragment key={message.id}>
              {index === firstUnread ? (
                <li className="flex items-center gap-3 font-medium text-brand-ink text-xs">
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-brand/40"
                  />
                  New
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-brand/40"
                  />
                </li>
              ) : null}
              <MessageRow message={message} name={thread.name} />
            </Fragment>
          ))}
        </ol>
      </section>

      <footer className="shrink-0 @4xl:px-4 px-3 @4xl:pb-4 pb-3">
        <div className="mx-auto max-w-2xl">
          <input
            aria-label="Files to attach"
            className="sr-only"
            multiple
            onChange={attach}
            ref={fileRef}
            tabIndex={-1}
            type="file"
          />
          <AIPromptInput
            aria-label={`Reply to ${thread.name}`}
            attachments={draft.attachments.map((name) => ({ id: name, name }))}
            onAttach={() => fileRef.current?.click()}
            onRemoveAttachment={(id) =>
              onDraftChange({
                ...draft,
                attachments: draft.attachments.filter((name) => name !== id),
              })
            }
            onSubmit={onSend}
            onValueChange={(text) => onDraftChange({ ...draft, text })}
            placeholder={`Reply to ${thread.name.split(" ")[0]}…`}
            value={draft.text}
          >
            <SmoothButton
              className="font-normal text-muted-foreground"
              onClick={onDraftWithAssistant}
              size="xs"
              type="button"
              variant="ghost"
            >
              <Sparkles aria-hidden="true" />
              Draft
            </SmoothButton>
          </AIPromptInput>
        </div>
      </footer>
    </div>
  );
};

const MessageRow = ({
  message,
  name,
}: {
  message: JobMessage;
  name: string;
}) => {
  if (message.from === "event") {
    return (
      <li className="text-center text-muted-foreground text-xs">
        {message.text} · {message.time}
      </li>
    );
  }
  const isShop = message.from === "shop";
  return (
    <li
      className={cn(
        "flex max-w-[85%] flex-col gap-1.5",
        isShop ? "items-end self-end" : "items-start self-start",
      )}
    >
      <div
        className={cn(
          "text-pretty rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isShop
            ? "rounded-br-md bg-foreground text-background"
            : "rounded-bl-md bg-muted text-foreground",
        )}
      >
        <span className="sr-only">{`${isShop ? "You" : name}: `}</span>
        {message.text}
      </div>
      {message.attachments?.map((file) => {
        const Icon = IMAGE_FILE.test(file) ? ImageIcon : FileText;
        return (
          <span
            className="flex max-w-full items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
            key={file}
          >
            <Icon
              aria-hidden="true"
              className="shrink-0 text-muted-foreground"
              size={16}
            />
            <span className="truncate">{file}</span>
          </span>
        );
      })}
      <span className="px-1 text-muted-foreground text-xs tabular-nums">
        {message.time}
      </span>
    </li>
  );
};

const SUMMARY_SOURCES = [
  { id: "messages", index: 1, title: "Rider's messages" },
  { id: "sheet", index: 2, title: "Job sheet" },
];

const CatchUpSummary = ({ text }: { text: string }) => {
  const { isDone, isWaiting, visible } = useReveal(text);
  return (
    <div className="min-h-12 max-w-prose">
      {isWaiting ? (
        <AILoader label="Reading the messages" variant="dots" />
      ) : (
        <AIResponse
          citations={SUMMARY_SOURCES}
          isStreaming={!isDone}
          text={visible}
        />
      )}
    </div>
  );
};

/** Several unread messages, folded into one sentence before the reply. */
const CatchUp = ({
  count,
  onDraft,
  onMarkRead,
  summary,
}: {
  count: number;
  onDraft: () => void;
  onMarkRead: () => void;
  summary: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="shrink-0 border-border border-b bg-muted/60 px-4 py-2 text-sm"
      exit={{ opacity: 0 }}
      initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
      transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT}
    >
      <div className="flex min-h-9 items-center gap-1">
        <p className="mr-auto font-medium">{messageCount(count)}</p>
        <SmoothButton
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          size="sm"
          type="button"
          variant="ghost"
        >
          {isOpen ? "Hide summary" : "Catch up"}
        </SmoothButton>
        <SmoothButton
          onClick={onMarkRead}
          size="sm"
          type="button"
          variant="ghost"
        >
          Mark as read
        </SmoothButton>
      </div>
      {isOpen ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="flex flex-col items-start gap-3 pt-1 pb-2"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT}
        >
          <CatchUpSummary text={summary} />
          <SmoothButton
            onClick={onDraft}
            size="sm"
            type="button"
            variant="outline"
          >
            <Sparkles aria-hidden="true" />
            Draft a reply
          </SmoothButton>
        </motion.div>
      ) : null}
    </motion.div>
  );
};

export default JobThread;
