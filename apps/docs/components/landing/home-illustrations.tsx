"use client";

import { LibraryPreview } from "@docs/components/illustrations/library-preview";
import { ReactLogo } from "@docs/components/landing/logos/react-logo";
import { ShadcnLogo } from "@docs/components/landing/logos/shadcn-logo";
import { TailwindLogo } from "@docs/components/landing/logos/tailwind-logo";
import { cn } from "@repo/shadcn-ui/lib/utils";
import AITaskList from "@repo/smoothui/components/ai-task-list";
import AIToolCall from "@repo/smoothui/components/ai-tool-call";
import Avatar, { AvatarGroup } from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import BarChart, { Bar } from "@repo/smoothui/components/bar-chart";
import CodeBlock from "@repo/smoothui/components/code-block";
import Input from "@repo/smoothui/components/input";
import Kbd from "@repo/smoothui/components/kbd";
import {
  ProgressIndicator,
  ProgressRoot,
  ProgressTrack,
} from "@repo/smoothui/components/progress";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { getAvatarUrl, somePeople } from "@smoothui/data";
import {
  IconArrowRightFill24,
  IconCheckFill24,
  IconLayersFill24,
  IconSparkleFill24,
} from "nucleo-core-fill-24";
import type { ReactNode } from "react";

const PEOPLE = somePeople(4, 12);
const CHART = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
  (day, index) => ({ day, value: [31, 44, 37, 58, 49, 74, 81][index] ?? 0 }),
);
const STUDIO_TASKS = [
  { id: "find", label: "Find the component", status: "done" },
  { id: "read", label: "Read its props", status: "done" },
  { id: "add", label: "Install the source", status: "pending" },
] as const;

export const HOME_BLOCK_SCENES = {
  "/docs/blocks/faqs": "faqs",
  "/docs/blocks/footer": "footer",
  "/docs/blocks/hero": "hero",
  "/docs/blocks/logo-clouds": "logos",
  "/docs/blocks/pricing": "pricing",
  "/docs/blocks/stats": "stats",
  "/docs/blocks/team-sections": "team",
  "/docs/blocks/testimonial": "testimonial",
} as const;

export type HomeScene =
  | (typeof HOME_BLOCK_SCENES)[keyof typeof HOME_BLOCK_SCENES]
  | "primitives"
  | "components"
  | "blocks"
  | "templates"
  | "motion"
  | "react"
  | "tokens"
  | "install"
  | "mcp"
  | "api"
  | "catalog";

const label = "font-medium text-[11px] text-muted-foreground leading-snug";
const heading = "font-semibold text-sm leading-tight tracking-[-0.025em]";
const panel =
  "relative w-full rounded-xl border border-foreground/10 bg-card bg-clip-padding p-3 text-card-foreground shadow-[0_1px_2px_--alpha(var(--color-foreground)/8%),0_8px_24px_-12px_--alpha(var(--color-foreground)/26%)]";

function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(panel, className)}>{children}</div>;
}

function Caption({ children }: { children: ReactNode }) {
  return <div className={label}>{children}</div>;
}

function LocalPortrait({ index = 0 }: { index?: number }) {
  const person = PEOPLE[index];
  return (
    <Avatar
      alt=""
      fallback={person.initials}
      size="sm"
      src={getAvatarUrl(person.avatar, 48)}
    />
  );
}

function ActivityGraph({ active = false }: { active?: boolean }) {
  return (
    <Panel
      className={cn(
        "max-w-55 motion-safe:transition-transform motion-safe:duration-200",
        active && "motion-safe:-translate-y-1",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Caption>Weekly activity</Caption>
        <Badge size="sm" variant="success">
          +12%
        </Badge>
      </div>
      <div className="mt-1 font-semibold text-2xl tabular-nums tracking-tight">
        8,429
      </div>
      <BarChart
        animationDuration={0}
        aria-label="Weekly activity"
        className="mt-1"
        data={CHART}
        height={57}
        margin={{ bottom: 0, left: 0, right: 0, top: 2 }}
        xDataKey="day"
      >
        <Bar dataKey="value" dither={{ cell: 2 }} name="Activity" />
      </BarChart>
    </Panel>
  );
}

function CodeSample({
  code,
  filename,
  language = "bash",
}: {
  code: string;
  filename: string;
  language?: "bash" | "json" | "tsx";
}) {
  return (
    <CodeBlock
      className="max-w-68 border-border bg-card text-[11px] shadow-foreground/10 shadow-sm [&_code]:text-[10px] [&_pre]:p-2.5"
      code={code}
      copyable={false}
      filename={filename}
      language={language}
      showLineNumbers={false}
      wrap
    />
  );
}

function RuntimeStage({ active }: { active: boolean }) {
  return (
    <div className="relative w-full max-w-68 pt-4 pr-3 pb-3">
      <div className="absolute inset-x-7 inset-y-3 rotate-[-8deg] rounded-2xl border border-brand/20 bg-brand/10 motion-safe:transition-transform motion-safe:duration-200 [div[data-active=true]_&]:rotate-[-12deg]" />
      <Panel className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconSparkleFill24 className="size-4 shrink-0 text-brand" />
            <span className={heading}>Reveal on entry</span>
          </div>
          <Badge size="sm" variant="secondary">
            {active ? "Playing" : "Ready"}
          </Badge>
        </div>
        <ProgressRoot
          aria-label="Reveal progress"
          locale="en"
          value={active ? 100 : 28}
        >
          <ProgressTrack size="sm">
            <ProgressIndicator />
          </ProgressTrack>
        </ProgressRoot>
        <div className="flex items-center justify-between gap-2">
          <Caption>Spring · 240 ms</Caption>
          <Kbd>Space</Kbd>
        </div>
      </Panel>
    </div>
  );
}

function MCPFlow({ active }: { active: boolean }) {
  return (
    <div className="flex w-full max-w-73 flex-col items-center">
      <div className="grid w-full grid-cols-2 gap-3">
        <Panel className="flex items-center justify-center gap-2 p-2.5">
          <IconSparkleFill24 className="size-4 shrink-0 text-brand" />
          <span className="font-medium text-xs">Agent</span>
        </Panel>
        <Panel className="flex items-center justify-center gap-2 p-2.5">
          <IconLayersFill24 className="size-4 shrink-0 text-brand" />
          <span className="font-medium text-xs">Registry</span>
        </Panel>
      </div>
      <div className="h-4 w-1/2 rounded-b-xl border-brand/60 border-x border-b" />
      <div className="h-3 w-px bg-brand/60" />
      <Panel className="p-2">
        <AITaskList
          className="border-0 shadow-none"
          label="shadcn MCP"
          tasks={STUDIO_TASKS.map((task) =>
            task.id === "add" && active ? { ...task, status: "done" } : task,
          )}
        />
      </Panel>
    </div>
  );
}

function BlockPreview({
  scene,
  active,
}: {
  scene: (typeof HOME_BLOCK_SCENES)[keyof typeof HOME_BLOCK_SCENES];
  active: boolean;
}) {
  switch (scene) {
    case "hero":
      return (
        <Panel className="max-w-59 overflow-hidden bg-linear-to-b from-brand/10 to-card text-center">
          <Badge size="sm">
            <IconSparkleFill24 className="size-3 text-brand" /> Studio
          </Badge>
          <div className="mt-2 font-allo-display font-semibold text-base tracking-tight">
            Give ideas a place.
          </div>
          <Caption>A workspace for creative teams.</Caption>
          <SmoothButton
            className="mx-auto mt-3 min-h-7! px-2.5! text-[11px]!"
            size="sm"
            variant="outline"
          >
            Start a project <IconArrowRightFill24 className="size-3" />
          </SmoothButton>
        </Panel>
      );
    case "pricing":
      return (
        <Panel className="max-w-48">
          <div className="flex items-center justify-between gap-2">
            <span className={heading}>Studio</span>
            <Badge className="bg-brand/15 text-foreground" size="sm">
              Popular
            </Badge>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            <span className="font-semibold text-2xl text-foreground tracking-tight">
              $24
            </span>{" "}
            / month
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <IconCheckFill24 className="size-3 text-brand" /> Unlimited projects
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs">
            <IconCheckFill24 className="size-3 text-brand" /> Shared libraries
          </div>
        </Panel>
      );
    case "testimonial":
      return (
        <Panel className="max-w-55">
          <span className="font-allo-display text-2xl text-foreground leading-none">
            “
          </span>
          <div className="pb-3 font-medium text-xs leading-relaxed">
            Our team can go from a first draft to a working idea in one
            afternoon.
          </div>
          <div className="flex items-center gap-2 border-border border-t pt-2">
            <LocalPortrait />
            <Caption>{PEOPLE[0].name} · Product designer</Caption>
          </div>
        </Panel>
      );
    case "faqs":
      return (
        <Panel className="max-w-56 space-y-1">
          <div className={heading}>Your questions, answered</div>
          <div className="mt-2 rounded-md bg-muted p-2 text-[11px]">
            <div className="font-medium">Can I install just one block?</div>
            <Caption>Yes. Each block ships separately.</Caption>
          </div>
          <div className="px-2 pt-1 font-medium text-[11px]">
            Can I change the theme?
          </div>
        </Panel>
      );
    case "footer":
      return (
        <Panel className="max-w-56">
          <Caption>Product updates</Caption>
          <div className="mt-2 flex items-center gap-1">
            <Input
              aria-label="Email"
              className="!text-[11px] h-7 min-w-0"
              readOnly
              value="you@studio.design"
            />
            <SmoothButton
              className="min-h-7! px-2! text-[11px]!"
              size="sm"
              variant="outline"
            >
              Join
            </SmoothButton>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-border border-t pt-2">
            <Caption>Components</Caption>
            <Caption>GitHub</Caption>
            <Caption>Changelog</Caption>
          </div>
        </Panel>
      );
    case "logos":
      return (
        <Panel className="max-w-56 text-center">
          <Caption>Built with open tools</Caption>
          <div className="mt-3 flex items-center justify-around">
            <ReactLogo className="size-6" />
            <TailwindLogo className="size-6 text-brand" />
            <ShadcnLogo className="size-5" />
          </div>
        </Panel>
      );
    case "stats":
      return <ActivityGraph active={active} />;
    case "team":
      return (
        <Panel className="max-w-52">
          <div className="flex items-center justify-between gap-2">
            <span className={heading}>Studio team</span>
            <Badge size="sm" variant="success">
              Available
            </Badge>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <AvatarGroup max={4}>
              {PEOPLE.map((person, index) => (
                <LocalPortrait index={index} key={person.name} />
              ))}
            </AvatarGroup>
            <Caption>4 members</Caption>
          </div>
        </Panel>
      );
    default:
      return null;
  }
}

function SceneContent({
  scene,
  active,
}: {
  scene: HomeScene;
  active: boolean;
}) {
  switch (scene) {
    case "primitives":
    case "components":
    case "blocks":
    case "templates":
      return <LibraryPreview active={active} scene={scene} />;
    case "hero":
    case "pricing":
    case "testimonial":
    case "faqs":
    case "footer":
    case "logos":
    case "stats":
    case "team":
      return <BlockPreview active={active} scene={scene} />;
    case "motion":
      return <RuntimeStage active={active} />;
    case "react":
      return (
        <CodeSample
          code={"<Button onClick={save}>\n  Save project\n</Button>"}
          filename="project.tsx"
          language="tsx"
        />
      );
    case "tokens":
      return (
        <Panel className="max-w-55">
          <div className="flex items-center gap-2">
            <LibraryPreview
              scene="swatches"
              active={active}
              size="size-9 shrink-0"
            />
            <div className={heading}>Theme tokens</div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-center">
            {[
              ["Surface", "bg-background"],
              ["Ink", "bg-foreground"],
              ["Brand", "bg-brand"],
            ].map(([name, color]) => (
              <div key={name}>
                <div
                  className={cn(
                    "mb-1 h-6 rounded-md border border-border",
                    color,
                  )}
                />
                <Caption>{name}</Caption>
              </div>
            ))}
          </div>
        </Panel>
      );
    case "install":
      return (
        <Panel className="max-w-55">
          <div className="flex items-center gap-2">
            <LibraryPreview
              scene="tray"
              active={active}
              size="size-9 shrink-0"
            />
            <div className={heading}>Install component</div>
          </div>
          <code className="mt-2 block rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px] leading-4">
            npx shadcn@latest add{" "}
            <span className="block font-medium">@smoothui/checkbox</span>
          </code>
        </Panel>
      );
    case "mcp":
      return <MCPFlow active={active} />;
    case "api":
      return (
        <div className="w-full max-w-68 space-y-2">
          <AIToolCall
            name="search_components"
            status="success"
            summary="3 results"
          />
          <CodeSample
            code={'{ "query": "checkbox" }'}
            filename="Registry API"
            language="json"
          />
        </div>
      );
    case "catalog":
      return (
        <Panel className="max-w-56 space-y-2">
          <div className={heading}>Catalog exports</div>
          {["llms.txt", "llms-components.json"].map((name) => (
            <div
              className="flex items-center gap-2 rounded-md bg-muted px-2 py-1.5"
              key={name}
            >
              <IconLayersFill24 className="size-3 shrink-0 text-brand" />
              <span className="min-w-0 truncate font-mono text-[11px]">
                {name}
              </span>
            </div>
          ))}
        </Panel>
      );
    default:
      return null;
  }
}

export function HomeIllustration({
  active = false,
  className,
  scene,
  transparent = false,
}: {
  active?: boolean;
  className?: string;
  scene: HomeScene;
  transparent?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative isolate flex min-h-39 w-full min-w-0 items-center justify-center overflow-hidden rounded-xl px-2.5 py-3 sm:px-3",
        !transparent && "bg-secondary/80",
        className,
      )}
      data-active={active}
      data-home-illustration={scene}
      inert
    >
      <SceneContent active={active} scene={scene} />
    </div>
  );
}
