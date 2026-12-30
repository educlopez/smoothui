"use client";

import Badge from "@repo/smoothui/components/badge";
import Dialog from "@repo/smoothui/components/dialog";
import Input from "@repo/smoothui/components/input";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import Textarea from "@repo/smoothui/components/textarea";
import { X } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useId, useState } from "react";
import { AttachButton, AttachmentList, mergeFiles } from "./attachments";
import type { PitchOutgoing } from "./pitch-data";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEPARATORS = /[\s,;]+/;

type CopyField = "bcc" | "cc";

const EMPTY: PitchOutgoing = {
  attachments: [],
  bcc: [],
  body: "",
  cc: [],
  subject: "",
  to: [],
};

const EMPTY_PENDING = { bcc: "", cc: "", to: "" };

export interface ComposeDialogProps {
  onOpenChange: (open: boolean) => void;
  onSend: (message: PitchOutgoing) => void;
  open: boolean;
}

/**
 * A new message. The draft lives here rather than in the dialog's body, so
 * closing it to check something in the list does not lose what was written.
 */
export const ComposeDialog = ({
  onOpenChange,
  onSend,
  open,
}: ComposeDialogProps) => {
  const formId = useId();
  const [draft, setDraft] = useState<PitchOutgoing>(EMPTY);
  // Text typed in a recipient field that is not an address chip yet.
  const [pending, setPending] = useState(EMPTY_PENDING);
  const [shown, setShown] = useState<CopyField[]>([]);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

  const patch = (next: Partial<PitchOutgoing>) =>
    setDraft((current) => ({ ...current, ...next }));

  const reset = () => {
    setDraft(EMPTY);
    setPending(EMPTY_PENDING);
    setShown([]);
    setErrors({});
  };

  /** Splits what was typed into valid addresses and whatever is left over. */
  const readPending = (field: "to" | CopyField) => {
    const parts = pending[field].split(SEPARATORS).filter(Boolean);
    const valid = parts.filter((part) => EMAIL.test(part));
    const invalid = parts.filter((part) => !EMAIL.test(part));
    return { emails: [...new Set([...draft[field], ...valid])], invalid };
  };

  const commit = (field: "to" | CopyField) => {
    const { emails, invalid } = readPending(field);
    patch({ [field]: emails });
    setPending((current) => ({ ...current, [field]: invalid.join(" ") }));
    setErrors((current) => ({
      ...current,
      [field]:
        invalid.length > 0 ? `${invalid[0]} is not an email address.` : "",
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = ["to", ...shown] as const;
    const next: Record<string, string> = {};
    const message = { ...draft };
    for (const field of fields) {
      const { emails, invalid } = readPending(field);
      message[field] = emails;
      if (invalid.length > 0) {
        next[field] = `${invalid[0]} is not an email address.`;
      }
    }
    if (message.to.length === 0 && !next.to) {
      next.to = "Add at least one recipient.";
    }
    setErrors(next);
    const [firstError] = Object.keys(next);
    if (firstError) {
      document.getElementById(`${formId}-${firstError}`)?.focus();
      return;
    }
    onSend(message);
    reset();
  };

  const recipientField = (field: "to" | CopyField, label: string) => (
    <RecipientField
      emails={draft[field]}
      error={errors[field]}
      id={`${formId}-${field}`}
      label={label}
      onCommit={() => commit(field)}
      onPendingChange={(value) => {
        setPending((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: "" }));
      }}
      onRemove={(email) =>
        patch({ [field]: draft[field].filter((item) => item !== email) })
      }
      pending={pending[field]}
    />
  );

  return (
    <Dialog
      footer={
        <>
          <SmoothButton
            onClick={() => {
              reset();
              onOpenChange(false);
            }}
            type="button"
            variant="outline"
          >
            Discard
          </SmoothButton>
          <SmoothButton form={formId} type="submit" variant="candy">
            Send
          </SmoothButton>
        </>
      }
      onOpenChange={onOpenChange}
      open={open}
      title="New message"
    >
      <form
        className="grid gap-4"
        id={formId}
        // Addresses are checked here, with a message next to the field.
        noValidate
        onSubmit={submit}
      >
        <div className="grid gap-2">
          {recipientField("to", "To")}
          {shown.length < 2 ? (
            <div className="flex gap-1">
              {(["cc", "bcc"] as const)
                .filter((field) => !shown.includes(field))
                .map((field) => (
                  <SmoothButton
                    className="text-muted-foreground"
                    key={field}
                    onClick={() => setShown((current) => [...current, field])}
                    size="xs"
                    type="button"
                    variant="ghost"
                  >
                    Add {field === "cc" ? "Cc" : "Bcc"}
                  </SmoothButton>
                ))}
            </div>
          ) : null}
        </div>
        {shown.includes("cc") ? recipientField("cc", "Cc") : null}
        {shown.includes("bcc") ? recipientField("bcc", "Bcc") : null}
        <div className="grid gap-1.5">
          <label className="font-medium text-sm" htmlFor={`${formId}-subject`}>
            Subject
          </label>
          <Input
            autoComplete="off"
            id={`${formId}-subject`}
            onChange={(event) => patch({ subject: event.target.value })}
            value={draft.subject}
          />
        </div>
        <div className="grid gap-1.5">
          <label className="font-medium text-sm" htmlFor={`${formId}-body`}>
            Message
          </label>
          <Textarea
            id={`${formId}-body`}
            onChange={(event) => patch({ body: event.target.value })}
            rows={6}
            value={draft.body}
          />
        </div>
        <AttachmentList
          files={draft.attachments}
          onRemove={(file) =>
            patch({
              attachments: draft.attachments.filter((item) => item !== file),
            })
          }
        />
        <div className="-mt-2 -ml-2">
          <AttachButton
            onAttach={(files) =>
              patch({ attachments: mergeFiles(draft.attachments, files) })
            }
          />
        </div>
      </form>
    </Dialog>
  );
};

const RecipientField = ({
  emails,
  error,
  id,
  label,
  onCommit,
  onPendingChange,
  onRemove,
  pending,
}: {
  emails: string[];
  error?: string;
  id: string;
  label: string;
  onCommit: () => void;
  onPendingChange: (value: string) => void;
  onRemove: (email: string) => void;
  pending: string;
}) => {
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const isSeparator = event.key === "Enter" || event.key === ",";
    if (isSeparator && pending.trim()) {
      event.preventDefault();
      onCommit();
      return;
    }
    const last = emails.at(-1);
    if (event.key === "Backspace" && pending === "" && last) {
      onRemove(last);
    }
  };

  return (
    <div className="grid gap-1.5">
      <label className="font-medium text-sm" htmlFor={id}>
        {label}
      </label>
      {emails.length > 0 ? (
        <ul
          aria-label={`${label} recipients`}
          className="flex flex-wrap gap-1.5"
        >
          {emails.map((email) => (
            <li className="min-w-0" key={email}>
              <Badge className="h-8 max-w-full gap-1 pr-0.5" variant="outline">
                <span className="min-w-0 truncate">{email}</span>
                <SmoothButton
                  aria-label={`Remove ${email}`}
                  className="size-7 text-muted-foreground"
                  onClick={() => onRemove(email)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </SmoothButton>
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <Input
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        autoComplete="email"
        id={id}
        inputMode="email"
        name={label.toLowerCase()}
        onBlur={() => {
          if (pending.trim()) {
            onCommit();
          }
        }}
        onChange={(event) => onPendingChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="name@example.com"
        // Not type="email": a browser strips the spaces and commas that
        // separate several pasted addresses.
        type="text"
        value={pending}
      />
      {error ? (
        <p
          className="text-destructive-ink text-sm"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default ComposeDialog;
