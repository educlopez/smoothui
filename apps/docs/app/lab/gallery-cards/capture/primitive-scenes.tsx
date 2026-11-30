"use client";

import Alert from "@repo/smoothui/components/alert";
import Badge from "@repo/smoothui/components/badge";
import Empty from "@repo/smoothui/components/empty";
import Input from "@repo/smoothui/components/input";
import Kbd from "@repo/smoothui/components/kbd";
import Meter from "@repo/smoothui/components/meter";
import Separator from "@repo/smoothui/components/separator";
import { PanelTop, Plus, RefreshCw, Search } from "lucide-react";
import { useState } from "react";

const actionClass =
  "focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-card px-3 text-sm outline-none hover:bg-secondary";

export function PrimitiveScene({ slug }: { slug: string }) {
  const [changed, setChanged] = useState(false);
  const [query, setQuery] = useState("");
  const toggle = () => setChanged((value) => !value);

  switch (slug) {
    case "alert":
      return (
        <div className="grid w-full max-w-80 gap-4">
          <button className={actionClass} onClick={toggle} type="button">
            Sync project
          </button>
          {changed ? (
            <Alert title="Project synced" variant="success">
              Changes are up to date.
            </Alert>
          ) : null}
        </div>
      );
    case "badge":
      return (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium">Summer release</span>
          <Badge variant={changed ? "success" : "warning"}>
            {changed ? "Published" : "Draft"}
          </Badge>
          <button
            aria-label="Publish release"
            className={actionClass}
            onClick={toggle}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={16} />
          </button>
        </div>
      );
    case "empty":
      return (
        <div className="flex w-full max-w-80 flex-col gap-4">
          <Input
            aria-label="Search projects"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects"
            value={query}
          />
          {query ? (
            <Empty
              icon={<Search aria-hidden="true" />}
              title="No matching projects"
            />
          ) : (
            <p className="px-3 py-2 text-sm">Summer release</p>
          )}
        </div>
      );
    case "kbd":
      return (
        <div className="grid gap-4">
          <button className={actionClass} onClick={toggle} type="button">
            {changed ? "Close search" : "Open search"}
            <Kbd>{changed ? "Esc" : "Ctrl"}</Kbd>
            {changed ? null : <Kbd>K</Kbd>}
          </button>
          {changed ? <Input aria-label="Search" placeholder="Search" /> : null}
        </div>
      );
    case "meter":
      return (
        <div className="grid w-full max-w-72 gap-4">
          <Meter label="Storage used" showValue value={changed ? 86 : 32} />
          <button className={actionClass} onClick={toggle} type="button">
            <Plus aria-hidden="true" size={16} /> Add files
          </button>
        </div>
      );
    case "separator":
      return (
        <div className="grid w-full max-w-72 gap-4">
          <div
            className={changed ? "grid gap-3" : "flex h-8 items-center gap-3"}
          >
            <span>Overview</span>
            <Separator orientation={changed ? "horizontal" : "vertical"} />
            <span>Settings</span>
          </div>
          <button className={actionClass} onClick={toggle} type="button">
            <PanelTop aria-hidden="true" size={16} /> Switch layout
          </button>
        </div>
      );
    default:
      return null;
  }
}
