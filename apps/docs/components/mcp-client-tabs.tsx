"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "fumadocs-ui/components/ui/tabs";
import Image from "next/image";
import { type ReactNode, useId, useState } from "react";
import { DocsTabButton } from "./docs-tab-button";

const CLIENTS = [
  { icon: "claude-app.png", label: "Claude Code", value: "claude" },
  { icon: "cursor-app.png", label: "Grok Build", value: "cursor" },
  { icon: "vscode.svg", label: "VS Code", value: "vscode" },
  { icon: "codex.png", label: "Codex", value: "codex" },
  { icon: "chatgpt-app.png", label: "ChatGPT", value: "chatgpt" },
] as const;

export function McpClientTabs({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string>(CLIENTS[0].value);
  const selectionId = useId();

  return (
    <Tabs className="docs-panel my-4" onValueChange={setActive} value={active}>
      <TabsList
        aria-label="MCP clients"
        className="docs-tab-rail not-prose flex flex-wrap items-center gap-0.5 rounded-t-[inherit] bg-card"
      >
        {CLIENTS.map(({ icon, label, value }) => (
          <TabsTrigger asChild key={value} value={value}>
            <DocsTabButton
              selected={active === value}
              selectionId={selectionId}
            >
              <Image
                alt=""
                className="size-4 shrink-0 object-contain"
                height={16}
                src={`/brand/agents/${icon}`}
                unoptimized
                width={16}
              />
              {label}
            </DocsTabButton>
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}

export function McpClientPanel({
  children,
  value,
}: {
  children: ReactNode;
  value: string;
}) {
  return (
    <TabsContent
      className="focus-ring rounded-b-[inherit] border-border border-t px-4 py-3 outline-none focus-visible:ring-inset [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
      value={value}
    >
      {children}
    </TabsContent>
  );
}
