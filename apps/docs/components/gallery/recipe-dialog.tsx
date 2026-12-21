"use client";
import { cn } from "@repo/smoothui-utils";
import Link from "next/link";
import {
  IconArrowUpRightFill24 as ArrowUpRight,
  IconCheckFill24 as Check,
  IconCopyFill24 as Copy,
  IconXmarkFill24 as X,
} from "nucleo-core-fill-24";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

const iconButton =
  "focus-ring state-transition inline-grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground";
function Snippet({ value, title }: { value: string; title: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) {
      return;
    }
    const timer = setTimeout(() => setStatus(""), 2200);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background">
      <div className="flex items-center justify-between gap-2 pl-4 text-sm">
        <span>{title}</span>
        <button
          type="button"
          className={cn(
            iconButton,
            "w-auto gap-1.5 px-3 [grid-auto-flow:column]",
          )}
          aria-label={`Copy ${title}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setStatus("Copied");
            } catch {
              setStatus("Select text to copy");
            }
          }}
        >
          {status === "Copied" ? (
            <Check aria-hidden="true" size={15} />
          ) : (
            <Copy aria-hidden="true" size={15} />
          )}
          <span role="status">{status || "Copy"}</span>
        </button>
      </div>
      <pre className="m-0 overflow-auto border-border border-t p-4 text-xs leading-relaxed">
        <code>{value}</code>
      </pre>
    </div>
  );
}

export function RecipeDialog({
  name,
  install,
  code,
  slug,
  docs,
  children,
  close,
}: {
  name: string;
  install: string;
  code: string;
  slug: string;
  docs: string;
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      onClose={(event) => {
        if (!event.currentTarget.open) {
          close();
        }
      }}
      aria-labelledby={title}
      className="not-prose fixed inset-0 m-auto max-h-[85dvh] w-[min(94vw,38rem)] overflow-auto rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-foreground/30"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-border border-b bg-card py-2 pr-2 pl-5">
        <h2 className="font-semibold text-base" id={title}>
          {name}
        </h2>
        <button
          className={iconButton}
          aria-label="Close code"
          type="button"
          onClick={() => dialog.current?.close()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="grid min-w-0 gap-4 p-4">
        <Snippet value={install} title="Install" />

        {children}
        <Snippet value={code} title="React" />
        <Link
          href={`/docs/components/${slug}`}
          className="focus-ring inline-flex min-h-10 items-center gap-1 justify-self-start rounded-lg px-1 text-sm outline-none hover:underline"
        >
          {docs} docs <ArrowUpRight aria-hidden="true" size={14} />
        </Link>
      </div>
    </dialog>
  );
}
