"use client";

import {
  CollapsiblePanel,
  CollapsibleRoot,
  CollapsibleTrigger,
} from "@repo/smoothui/components/collapsible";
import { LineSparkline } from "@repo/smoothui/components/sparkline";
import { cn } from "@repo/smoothui-utils";
import { Ruler } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Job,
  type JobCheck,
  type JobStage,
  STAGES,
} from "./workshop-data";

/** What the mechanic checks before answering, the blocking facts first. */
export const JobSheet = ({ thread }: { thread: Job }) => {
  const { sheet } = thread;
  return (
    <div className="flex flex-col">
      <StageTrack stage={thread.stage} />

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 px-4 pb-4 text-sm">
        <dt className="text-muted-foreground">Bike</dt>
        <dd className="truncate text-right">{thread.bike}</dd>
        <dt className="text-muted-foreground">Job</dt>
        <dd className="text-right tabular-nums">
          {thread.service}, {thread.ticket}
        </dd>
        <dt className="text-muted-foreground">Mechanic</dt>
        <dd className="truncate text-right">{thread.assignee}</dd>
      </dl>

      {sheet.limits.length > 0 ? (
        <section aria-label="Limits" className="px-4 pb-4">
          <div className="flex gap-3 rounded-lg border border-border bg-muted p-3 text-sm">
            <Ruler
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-muted-foreground"
              size={16}
            />
            <ul className="min-w-0">
              {sheet.limits.map((limit) => (
                <li key={limit.part}>
                  <span className="font-medium">{limit.part}</span>{" "}
                  <span className="text-muted-foreground">{limit.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <SheetSection hint={sheet.checksDate} title="Wear">
        <ul className="divide-y divide-border">
          {sheet.checks.map((check) => (
            <Check check={check} key={check.id} />
          ))}
        </ul>
      </SheetSection>

      <SheetSection count={sheet.parts.length} title="Parts">
        <Rows
          empty="No parts yet"
          rows={sheet.parts.map((item) => ({
            detail: item.detail,
            id: item.name,
            side: item.status,
            title: item.name,
          }))}
        />
      </SheetSection>

      <SheetSection title="Bike">
        <Rows
          empty="No details yet"
          rows={sheet.spec.map((item) => ({
            id: item.label,
            side: item.value,
            title: item.label,
          }))}
        />
      </SheetSection>

      <SheetSection count={sheet.history.length} title="Past visits">
        <Rows
          empty="First visit"
          rows={sheet.history.map((item) => ({
            detail: item.summary,
            id: item.title,
            side: item.date,
            title: item.title,
          }))}
        />
      </SheetSection>

      <SheetSection defaultOpen={false} title="Contact">
        <Rows
          empty="No contact details"
          rows={sheet.contact.map((item) => ({
            id: item.label,
            side: item.value,
            title: item.label,
          }))}
        />
      </SheetSection>
    </div>
  );
};

/** Where the bike is in the shop, as steps already behind it. */
const StageTrack = ({ stage }: { stage: JobStage }) => {
  const at = STAGES.indexOf(stage);
  return (
    <div className="px-4 pt-4 pb-4">
      <p className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{stage}</span>
        <span className="text-muted-foreground tabular-nums">
          {at + 1} of {STAGES.length}
        </span>
      </p>
      <div aria-hidden="true" className="mt-2 grid grid-cols-4 gap-1">
        {STAGES.map((item, index) => (
          <span
            className={cn(
              "h-1.5 rounded-full",
              index <= at ? "bg-brand" : "bg-foreground/10",
            )}
            key={item}
          />
        ))}
      </div>
    </div>
  );
};

const SheetSection = ({
  children,
  count,
  defaultOpen = true,
  hint,
  title,
}: {
  children: ReactNode;
  count?: number;
  defaultOpen?: boolean;
  hint?: string;
  title: string;
}) => (
  <CollapsibleRoot
    className="rounded-none border-0 border-border border-t bg-transparent"
    defaultOpen={defaultOpen}
  >
    <h3>
      <CollapsibleTrigger className="min-h-11 border-b-0 py-2">
        {title}
        {count ? (
          <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">
            {count}
          </span>
        ) : null}
        {hint ? (
          <span className="ml-1.5 font-normal text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </CollapsibleTrigger>
    </h3>
    <CollapsiblePanel className="text-foreground">{children}</CollapsiblePanel>
  </CollapsibleRoot>
);

const Check = ({ check }: { check: JobCheck }) => (
  <li className="flex items-center gap-3 py-2.5">
    <div className="min-w-0 flex-1">
      <p className="text-muted-foreground text-sm">{check.label}</p>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="font-semibold text-lg tabular-nums tracking-tight">
          {check.value}
        </span>
        <span className="text-muted-foreground text-xs">{check.unit}</span>
        {check.alert ? (
          <span className="font-medium text-destructive-ink text-xs">
            {check.alert}
          </span>
        ) : null}
      </p>
    </div>
    <LineSparkline
      aria-label={`${check.label}, last ${check.trend.length} readings`}
      className="w-24 shrink-0"
      color={check.alert ? "chart-1" : "chart-2"}
      data={check.trend.map((value) => ({ value }))}
      dataKey="value"
      endDot
      height={32}
      yDomain={check.scale}
    />
  </li>
);

const Rows = ({
  empty,
  rows,
}: {
  empty: string;
  rows: { detail?: string; id: string; side: string; title: string }[];
}) =>
  rows.length === 0 ? (
    <p className="text-muted-foreground">{empty}</p>
  ) : (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">{row.title}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {row.side}
            </span>
          </div>
          {row.detail ? (
            <p className="text-pretty text-muted-foreground">{row.detail}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );

export default JobSheet;
