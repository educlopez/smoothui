"use client";

import type { FileTreeItem } from "@repo/smoothui/components/file-tree";
import FileTree from "@repo/smoothui/components/file-tree";
import { useState } from "react";

const items: FileTreeItem[] = [
  {
    children: [
      {
        children: [
          { id: "button", name: "button.tsx", type: "file" },
          { id: "card", name: "card.tsx", type: "file" },
        ],
        id: "components",
        name: "components",
        type: "folder",
      },
      { id: "layout", name: "layout.tsx", type: "file" },
      { id: "page", name: "page.tsx", type: "file" },
    ],
    id: "app",
    name: "app",
    type: "folder",
  },
  {
    children: [
      { id: "utils", name: "utils.ts", type: "file" },
      { id: "hooks", name: "use-toggle.ts", type: "file" },
    ],
    id: "lib",
    name: "lib",
    type: "folder",
  },
  { badge: "new", id: "readme", name: "README.md", type: "file" },
  { id: "package", name: "package.json", type: "file" },
];

const files: Record<string, { name: string; source: string }> = {
  button: {
    name: "button.tsx",
    source:
      'export const Button = () => (\n  <button type="button">Save</button>\n);',
  },
  card: {
    name: "card.tsx",
    source:
      "export const Card = ({ children }) => (\n  <article>{children}</article>\n);",
  },
  hooks: {
    name: "use-toggle.ts",
    source:
      "export const useToggle = () => {\n  const [open, setOpen] = useState(false);\n  return [open, () => setOpen(v => !v)];\n};",
  },
  layout: {
    name: "layout.tsx",
    source:
      "export default function Layout({ children }) {\n  return <main>{children}</main>;\n}",
  },
  package: {
    name: "package.json",
    source: '{\n  "name": "new-workspace",\n  "private": true\n}',
  },
  page: {
    name: "page.tsx",
    source:
      'import { Button } from "./components/button";\n\nexport default function Page() {\n  return <Button />;\n}',
  },
  readme: {
    name: "README.md",
    source: "# New workspace\n\nUse the file tree to browse the source.",
  },
  utils: {
    name: "utils.ts",
    source:
      'export const slug = (name: string) =>\n  name.toLowerCase().replaceAll(" ", "-");',
  },
};

export default function FileTreeDemo() {
  const [selected, setSelected] = useState("page");
  const [opened, setOpened] = useState("page");
  const current = files[opened];

  return (
    <div className="mx-auto grid w-full max-w-[36rem] overflow-hidden rounded-xl border border-border bg-card min-[456px]:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
      <div className="min-w-0 border-border border-b p-1.5 min-[456px]:border-e min-[456px]:border-b-0">
        <FileTree
          defaultExpanded={["app"]}
          indent={12}
          items={items}
          onSelectedChange={(id) => {
            setSelected(id);
            if (files[id]) {
              setOpened(id);
            }
          }}
          selected={selected}
          showLines
        />
      </div>
      <section aria-label={current.name} className="min-w-0">
        <p
          className="border-border border-b px-3 py-2 font-medium font-mono text-foreground text-xs"
          role="status"
        >
          {current.name}
        </p>
        <pre className="min-h-24 whitespace-pre-wrap break-words p-3 font-mono text-muted-foreground text-xs leading-relaxed">
          <code>{current.source}</code>
        </pre>
      </section>
    </div>
  );
}
