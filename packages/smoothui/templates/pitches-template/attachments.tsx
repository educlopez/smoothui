"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { FileText, ImageIcon, Paperclip, X } from "lucide-react";
import { type ChangeEvent, useRef } from "react";
import type { PitchAttachment } from "./pitch-data";

const IMAGE_FILE = /\.(?:avif|gif|jpe?g|png|webp)$/i;

/** Received files: pictures are shown, everything else is a chip. */
export const MessageAttachments = ({ files }: { files: PitchAttachment[] }) => {
  const pictures = files.filter((file) => file.src);
  const others = files.filter((file) => !file.src).map((file) => file.name);
  return (
    <div className="flex flex-col gap-3">
      {pictures.length > 0 ? (
        <ul aria-label="Pictures" className="flex flex-wrap gap-3">
          {pictures.map((file) => (
            <li key={file.name}>
              <a
                className="focus-ring group/picture block w-56 overflow-hidden rounded-lg border border-border bg-card outline-none"
                href={file.src}
                rel="noopener"
                target="_blank"
              >
                <img
                  alt=""
                  className="aspect-[3/2] w-full object-cover"
                  height={150}
                  loading="lazy"
                  src={file.src}
                  width={224}
                />
                <span className="block truncate px-3 py-2 text-sm group-hover/picture:underline">
                  {file.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <AttachmentList files={others} />
    </div>
  );
};

/** File chips, for a received message and for a draft alike. */
export const AttachmentList = ({
  files,
  onRemove,
}: {
  files: string[];
  onRemove?: (file: string) => void;
}) => {
  if (files.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Attachments" className="flex flex-wrap gap-2">
      {files.map((file) => {
        const Icon = IMAGE_FILE.test(file) ? ImageIcon : FileText;
        return (
          <li
            className="flex min-h-9 min-w-0 max-w-full items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm"
            key={file}
          >
            <Icon
              aria-hidden="true"
              className="shrink-0 text-muted-foreground"
              size={16}
            />
            <span className="min-w-0 truncate">{file}</span>
            {onRemove ? (
              <SmoothButton
                aria-label={`Remove ${file}`}
                className="-mr-2 text-muted-foreground"
                onClick={() => onRemove(file)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" />
              </SmoothButton>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
};

/** Opens the system file dialog. Only names are kept: nothing is uploaded. */
export const AttachButton = ({
  onAttach,
}: {
  onAttach: (files: string[]) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    onAttach([...(event.target.files ?? [])].map((file) => file.name));
    // Cleared so the same file can be picked again after being removed.
    event.target.value = "";
  };

  return (
    <>
      <input
        aria-label="Files to attach"
        className="sr-only"
        multiple
        onChange={pick}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      <SmoothButton
        aria-label="Attach files"
        className="text-muted-foreground"
        onClick={() => inputRef.current?.click()}
        size="icon"
        type="button"
        variant="ghost"
      >
        <Paperclip aria-hidden="true" />
      </SmoothButton>
    </>
  );
};

export const mergeFiles = (current: string[], added: string[]): string[] => [
  ...new Set([...current, ...added]),
];
