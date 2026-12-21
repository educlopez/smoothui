"use client";

import ButtonCopy from "@repo/smoothui/components/button-copy";

const COMMAND = "npx shadcn@latest add @smoothui/button-copy";

export default function ButtonCopyDemo() {
  return (
    <div className="flex w-full max-w-md items-center gap-2 rounded-2xl border border-border bg-card p-2 pl-4">
      <code className="min-w-0 flex-1 font-mono text-foreground text-xs sm:text-sm">
        <span className="whitespace-nowrap">npx shadcn@latest add</span>{" "}
        <span className="whitespace-nowrap">@smoothui/button-copy</span>
      </code>
      <ButtonCopy
        aria-label="Copy install command"
        className="bg-primary"
        text={COMMAND}
      />
    </div>
  );
}
