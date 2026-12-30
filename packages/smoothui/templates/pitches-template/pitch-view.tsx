"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import Textarea from "@repo/smoothui/components/textarea";
import {
  Archive,
  ArrowLeft,
  Check,
  FolderInput,
  Reply,
  ReplyAll,
  SendHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AttachButton,
  AttachmentList,
  MessageAttachments,
  mergeFiles,
} from "./attachments";
import { ThreadSummary, WriteWithAI } from "./pitch-assistant";
import {
  authorOf,
  latestMessage,
  type Pitch,
  type PitchAssistant,
  type PitchStatus,
  participantsOf,
  STATUS_LABEL,
} from "./pitch-data";
import { type PitchRemoval, TimingBadge } from "./pitch-list";

const STATUSES: PitchStatus[] = [
  "new",
  "shortlisted",
  "waiting",
  "commissioned",
];

export interface ReplyDraft {
  attachments: string[];
  body: string;
  /** Answer everyone in the thread rather than the last person who wrote. */
  everyone: boolean;
}

export interface PitchViewProps {
  /** Null while no reply is being written. */
  draft: ReplyDraft | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onDraftChange: (draft: ReplyDraft | null) => void;
  onMove: (status: PitchStatus) => void;
  onRemove: (removal: PitchRemoval) => void;
  onSend: (draft: ReplyDraft, to: string[]) => void;
  pitch: Pitch;
}

const recipientsOf = (pitch: Pitch, everyone: boolean) => {
  const people = participantsOf(pitch);
  if (everyone) {
    return people;
  }
  const incoming = pitch.messages.filter((item) => !item.outgoing);
  return [incoming.at(-1)?.from ?? authorOf(pitch)];
};

export const PitchView = ({
  pitch,
  draft,
  headingRef,
  onBack,
  onDraftChange,
  onMove,
  onRemove,
  onSend,
}: PitchViewProps) => {
  const canReplyAll = participantsOf(pitch).length > 1;

  const moveItems: DropdownMenuItemConfig[] = STATUSES.map((status) => ({
    disabled: status === pitch.status,
    icon:
      status === pitch.status ? (
        <Check aria-label="Current" size={16} />
      ) : (
        <span aria-hidden="true" className="block size-4" />
      ),
    key: status,
    label: STATUS_LABEL[status],
    onSelect: () => onMove(status),
  }));

  const startReply = (everyone: boolean) =>
    onDraftChange({ attachments: [], body: "", everyone });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 flex-col gap-2 border-border border-b @4xl:px-6 px-4 py-3">
        <div className="flex items-center gap-1">
          <SmoothButton
            className="-ml-3 @4xl:hidden text-muted-foreground"
            onClick={onBack}
            size="sm"
            type="button"
            variant="ghost"
          >
            <ArrowLeft aria-hidden="true" />
            Pitches
          </SmoothButton>
          <Badge className="@4xl:inline-flex hidden" variant="outline">
            {STATUS_LABEL[pitch.status]}
          </Badge>
          <div className="ml-auto flex">
            <SmoothButton
              aria-label="Archive pitch"
              className="text-muted-foreground"
              onClick={() => onRemove("archived")}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Archive aria-hidden="true" />
            </SmoothButton>
            <DropdownMenu align="end" items={moveItems}>
              <SmoothButton
                aria-label="Move pitch"
                className="text-muted-foreground"
                size="icon"
                type="button"
                variant="ghost"
              >
                <FolderInput aria-hidden="true" />
              </SmoothButton>
            </DropdownMenu>
            <SmoothButton
              aria-label="Delete pitch"
              className="-mr-2 text-muted-foreground"
              onClick={() => onRemove("deleted")}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Trash2 aria-hidden="true" />
            </SmoothButton>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2
            className="focus-ring text-balance rounded-sm font-semibold text-xl tracking-tight outline-none"
            ref={headingRef}
            tabIndex={-1}
          >
            {pitch.subject}
          </h2>
          <span className="flex flex-wrap gap-1.5">
            <TimingBadge timing={pitch.timing} />
            {pitch.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </span>
        </div>
        <dl className="mt-1 grid @2xl:grid-cols-4 grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {[
            { label: "Section", value: pitch.brief.section },
            { label: "Words", value: pitch.brief.words },
            { label: "Fee", value: pitch.brief.fee },
            { label: "Filing", value: pitch.brief.filing },
          ].map((item) => (
            <div className="min-w-0" key={item.label}>
              <dt className="text-muted-foreground text-xs">{item.label}</dt>
              <dd className="truncate font-medium tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section
        aria-label="Messages"
        className="min-h-0 flex-1 overflow-y-auto @4xl:px-6 px-4"
      >
        <div className="mx-auto flex max-w-3xl flex-col divide-y divide-border">
          {pitch.assistant?.summary ? (
            <ThreadSummary
              messages={pitch.messages}
              summary={pitch.assistant.summary}
            />
          ) : null}
          {pitch.messages.map((message) => (
            <article className="flex gap-3 py-6" key={message.id}>
              <Avatar
                alt=""
                fallback={message.from.name.slice(0, 1)}
                size="lg"
                src={message.from.avatar}
              />
              <div className="min-w-0 flex-1">
                <header className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="font-medium text-sm">
                    {message.from.name}
                    {message.outgoing ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        (you)
                      </span>
                    ) : null}
                  </h3>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {message.time}
                  </span>
                </header>
                <p className="truncate text-muted-foreground text-sm">
                  {message.from.email}
                </p>
                <div className="mt-4 flex flex-col gap-3 text-pretty leading-relaxed">
                  {message.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {message.attachments?.length ? (
                  <div className="mt-4">
                    <MessageAttachments files={message.attachments} />
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="shrink-0 border-border border-t @4xl:px-6 px-4 py-3">
        <div className="mx-auto max-w-3xl">
          {draft ? (
            <ReplyForm
              assistant={pitch.assistant}
              canReplyAll={canReplyAll}
              draft={draft}
              // A new form per pitch, so focus lands in the right one.
              key={pitch.id}
              onChange={onDraftChange}
              onSend={onSend}
              recipients={recipientsOf(pitch, draft.everyone)}
            />
          ) : (
            <div className="flex gap-2">
              <SmoothButton
                onClick={() => startReply(false)}
                type="button"
                variant="outline"
              >
                <Reply aria-hidden="true" />
                Reply
              </SmoothButton>
              {canReplyAll ? (
                <SmoothButton
                  onClick={() => startReply(true)}
                  type="button"
                  variant="ghost"
                >
                  <ReplyAll aria-hidden="true" />
                  Reply all
                </SmoothButton>
              ) : null}
              <span className="sr-only">
                Last message {latestMessage(pitch).time}
              </span>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};

const ReplyForm = ({
  assistant,
  canReplyAll,
  draft,
  onChange,
  onSend,
  recipients,
}: {
  assistant?: PitchAssistant;
  canReplyAll: boolean;
  draft: ReplyDraft;
  onChange: (draft: ReplyDraft | null) => void;
  onSend: (draft: ReplyDraft, to: string[]) => void;
  recipients: { email: string; name: string }[];
}) => {
  const fieldRef = useRef<HTMLDivElement>(null);
  const [isAssisting, setIsAssisting] = useState(false);
  const isEmpty = draft.body.trim() === "";

  useEffect(() => {
    fieldRef.current?.querySelector("textarea")?.focus();
  }, []);

  const send = () => {
    if (!isEmpty) {
      onSend(
        draft,
        recipients.map((person) => person.email),
      );
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      send();
    }
  };

  return (
    <form aria-label="Reply" className="flex flex-col gap-3" onSubmit={submit}>
      <p className="flex min-h-8 items-center gap-2 text-sm">
        <span className="min-w-0 truncate">
          <span className="text-muted-foreground">To </span>
          {recipients.map((person) => person.name).join(", ")}
        </span>
        {canReplyAll ? (
          <SmoothButton
            className="ml-auto text-muted-foreground"
            onClick={() => onChange({ ...draft, everyone: !draft.everyone })}
            size="xs"
            type="button"
            variant="ghost"
          >
            {draft.everyone ? "Reply to one" : "Reply all"}
          </SmoothButton>
        ) : null}
      </p>
      <div ref={fieldRef}>
        <Textarea
          aria-label="Message"
          className="field-sizing-content max-h-72 min-h-24"
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
          onKeyDown={onKeyDown}
          placeholder="Write a reply…"
          rows={4}
          value={draft.body}
        />
      </div>
      {assistant && isAssisting ? (
        <WriteWithAI
          body={draft.body}
          onBodyChange={(body) => onChange({ ...draft, body })}
          onClose={() => {
            setIsAssisting(false);
            fieldRef.current?.querySelector("textarea")?.focus();
          }}
          replies={assistant.replies}
        />
      ) : null}
      <AttachmentList
        files={draft.attachments}
        onRemove={(file) =>
          onChange({
            ...draft,
            attachments: draft.attachments.filter((item) => item !== file),
          })
        }
      />
      <div className="flex items-center gap-2">
        <AttachButton
          onAttach={(files) =>
            onChange({
              ...draft,
              attachments: mergeFiles(draft.attachments, files),
            })
          }
        />
        {assistant && assistant.replies.length > 0 && !isAssisting ? (
          <SmoothButton
            className="text-muted-foreground"
            onClick={() => setIsAssisting(true)}
            type="button"
            variant="ghost"
          >
            <Sparkles aria-hidden="true" />
            Write with AI
          </SmoothButton>
        ) : null}
        <SmoothButton
          className="ml-auto"
          onClick={() => onChange(null)}
          type="button"
          variant="ghost"
        >
          Discard
        </SmoothButton>
        <SmoothButton disabled={isEmpty} type="submit" variant="candy">
          <SendHorizontal aria-hidden="true" />
          Send
        </SmoothButton>
      </div>
    </form>
  );
};

export default PitchView;
