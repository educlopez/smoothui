"use client";

import {
  type ChartMessagesInput,
  useChartFamilyMessages,
} from "@repo/smoothui/components/chart";
import type { GanttScaleName } from "./gantt-scale";

/** The Gantt strings. Pass any of them to the root's `messages` prop to replace it. */
export interface GanttMessages {
  /** Tooltip of the handle that draws a dependency. */
  ganttAddDependency: string;
  /** Accessible description of a task other tasks wait for. */
  ganttBlocks: (names: string) => string;
  /** Accessible description of a task with predecessors. */
  ganttDependsOn: (names: string) => string;
  /** How to move through the grid from the keyboard; read once when it takes focus. */
  ganttKeyboardHint: string;
  /** End of a task that is still running. */
  ganttOngoing: string;
  /** The period the Today reveal adds when it is a week. */
  ganttPreviousWeek: string;
  /** "40% done". */
  ganttProgress: (percent: string) => string;
  /** Label of a quarter tick, "Q1 2027". */
  ganttQuarter: (quarter: number, year: number) => string;
  /** "Mar 3, 2026 to Mar 10, 2026". */
  ganttRange: (start: string, end: string) => string;
  /** Accessible name of the button that removes a dependency. */
  ganttRemoveDependency: (source: string, target: string) => string;
  /** Accessible name of the scale toggle. */
  ganttScale: string;
  /** Label of each scale in the toggle. */
  ganttScales: Record<GanttScaleName, string>;
  /** Said after a task's name while it is selected. */
  ganttSelected: string;
  /** One sentence for the task the keyboard is on. */
  ganttTask: (task: {
    name: string;
    kind?: string;
    range: string;
    progress?: string;
    selected?: boolean;
  }) => string;
  /** Accessible name of the task grid when the chart has no `aria-label`. */
  ganttTasks: string;
  /** Visible text of the Today chip. */
  ganttToday: string;
  /** What a click on the Today chip does, after its visible text. */
  ganttTodayAction: (
    action: "show" | "hide" | "return",
    period: string,
  ) => string;
}

/** English defaults. */
export const ganttMessages: GanttMessages = {
  ganttAddDependency: "Drag to add dependency",
  ganttBlocks: (names) => `Blocks ${names}.`,
  ganttDependsOn: (names) => `Depends on ${names}.`,
  ganttKeyboardHint:
    "Use the up and down arrow keys to move between tasks, left and right to move between the phases of a task, Enter to select, Shift with left or right to move through time, Page Up and Page Down to move a whole view.",
  ganttOngoing: "ongoing",
  ganttPreviousWeek: "previous week",
  ganttProgress: (percent) => `${percent} done`,
  ganttQuarter: (quarter, year) => `Q${quarter} ${year}`,
  ganttRange: (start, end) => `${start} to ${end}`,
  ganttRemoveDependency: (source, target) =>
    `Remove dependency from ${source} to ${target}`,
  ganttScale: "Time scale",
  ganttScales: { day: "Day", month: "Month", quarter: "Quarter", week: "Week" },
  ganttSelected: "selected",
  ganttTask: ({ name, kind, range, progress, selected }) =>
    [`${name}${selected ? ", selected" : ""}`, kind, range, progress]
      .filter(Boolean)
      .join(", "),
  ganttTasks: "Tasks",
  ganttToday: "Today",
  ganttTodayAction: (action, period) =>
    action === "return"
      ? "go back to today"
      : `${action === "show" ? "show" : "hide"} ${period}`,
};

/** What the `messages` prop of `GanttChart` takes: the shared chart strings and the Gantt ones. */
export type GanttMessagesInput = ChartMessagesInput & Partial<GanttMessages>;

/** The Gantt strings: English defaults with the root's `messages` on top. */
export function useGanttMessages(): GanttMessages {
  return useChartFamilyMessages(ganttMessages);
}
