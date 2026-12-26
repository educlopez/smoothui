"use client";

import AttachmentFill from "@repo/smoothui/components/attachment-fill";
import { Paperclip } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface Entry {
  added: number;
  id: string;
  name: string;
  url?: string;
}
const example = "/examples/gallery-art/alpine-dawn.webp";

export default function AttachmentFillDemo() {
  const picker = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const [files, setFiles] = useState<Entry[]>([
    { added: -4000, id: "cover", name: "Alpine dawn.webp", url: example },
  ]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const objects = urls.current;
    return () => {
      for (const url of objects) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);
  const pending = files.some((file) => now - file.added < 1750);
  useEffect(() => {
    if (!pending) {
      return;
    }
    const timer = window.setInterval(() => setNow(performance.now()), 80);
    return () => window.clearInterval(timer);
  }, [pending]);
  return (
    <div className="w-full max-w-[25rem] rounded-md border border-input bg-card p-2 text-foreground shadow-xs">
      <AttachmentFill
        attachments={files.map((file) => ({
          id: file.id,
          name: file.name,
          progress: (now - file.added) / 1750,
          thumbnail: file.url ? (
            <Image
              alt=""
              draggable={false}
              src={file.url}
              width={112}
              height={112}
              unoptimized
            />
          ) : undefined,
        }))}
        className={files.length ? "mb-2" : undefined}
        onRemove={(file) => {
          const local = files.find((entry) => entry.id === file.id)?.url;
          setFiles((old) => old.filter(({ id }) => id !== file.id));
          if (local?.startsWith("blob:")) {
            window.setTimeout(() => {
              URL.revokeObjectURL(local);
              urls.current.delete(local);
            }, 250);
          }
        }}
      />
      <textarea
        aria-label="Message"
        className="focus-ring block min-h-14 w-full resize-none rounded-sm bg-transparent p-1 text-base outline-none placeholder:text-muted-foreground md:pointer-fine:text-sm"
        placeholder="Ask about these files…"
      />
      <div className="flex items-center justify-between">
        <button
          aria-label="Attach files"
          type="button"
          className="focus-ring state-transition grid size-(--sui-control) place-items-center rounded-md outline-none hover:bg-muted"
          onClick={() => picker.current?.click()}
        >
          <Paperclip aria-hidden="true" className="size-4" />
        </button>
        <span className="text-muted-foreground text-xs">Studio workspace</span>
      </div>
      <input
        type="file"
        aria-label="Choose attachments"
        hidden
        multiple
        ref={picker}
        onChange={(event) => {
          const added = performance.now();
          const batch = Array.from(event.currentTarget.files ?? [], (file) => {
            const url = file.type.startsWith("image/")
              ? URL.createObjectURL(file)
              : undefined;
            if (url) {
              urls.current.add(url);
            }
            return { added, id: crypto.randomUUID(), name: file.name, url };
          });
          setNow(added);
          setFiles((old) => [...old, ...batch]);
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}
