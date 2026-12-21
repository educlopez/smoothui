"use client";

import {
  type ChartMessagesInput,
  useChartFamilyMessages,
} from "@repo/smoothui/components/chart";

/** Strings of the heatmap, funnel and sankey charts. Pass any of them to a root's `messages` prop to replace it. */
export interface FlowChartMessages {
  funnelKeyboardHint: string;
  /** One funnel stage: "Leads: 6,800, 55% of the first stage". */
  funnelStage: (label: string, value: string, percent: string) => string;
  /** One cell, announced and shown in the tooltip: "12 Mar 2026: 14, level 3 of 4". */
  heatmapCell: (label: string, value: string, level: string) => string;
  heatmapKeyboardHint: string;
  /** Accessible name of the heatmap legend. */
  heatmapLegend: string;
  /** Label before the swatches of a heatmap legend. */
  heatmapLess: string;
  /** A level in words, so it does not depend on colour: "level 3 of 4". Level 0 is "no activity". */
  heatmapLevel: (level: number, levels: number) => string;
  /** Label after the swatches of a heatmap legend. */
  heatmapMore: string;
  /** Text of a cell without a value. */
  heatmapNoValue: string;
  /** Quarter label of a heatmap separator. */
  heatmapQuarter: (quarter: number) => string;
  /** Tooltip heading of a link. */
  sankeyFlow: string;
  sankeyKeyboardHint: string;
  /** One sankey link: "Organic search to Homepage: 400". */
  sankeyLink: (source: string, target: string, value: string) => string;
  /** One sankey node: "Homepage: 1,200, 3 incoming flows, 2 outgoing flows". */
  sankeyNode: (
    name: string,
    value: string,
    incoming: number,
    outgoing: number,
  ) => string;
}

/** English defaults. */
export const flowChartMessages: FlowChartMessages = {
  funnelKeyboardHint:
    "Use the arrow keys to move between stages, Home and End to jump to the first and last.",
  funnelStage: (label, value, percent) =>
    `${label}: ${value}, ${percent} of the first stage`,
  heatmapCell: (label, value, level) => `${label}: ${value}, ${level}`,
  heatmapKeyboardHint:
    "Use the arrow keys to move between cells, Home and End to jump to the first and last cell of the row.",
  heatmapLegend: "Colour scale",
  heatmapLess: "Less",
  heatmapLevel: (level, levels) =>
    level === 0 ? "no activity" : `level ${level} of ${levels}`,
  heatmapMore: "More",
  heatmapNoValue: "No data",
  heatmapQuarter: (quarter) => `Q${quarter}`,
  sankeyFlow: "Flow",
  sankeyKeyboardHint:
    "Up and down move between the nodes of a column, left and right change column. Shift with right enters the outgoing flows of a node, Shift with left its incoming flows; on a flow, up and down move between its siblings, left goes to its source and right to its target.",
  sankeyLink: (source, target, value) => `${source} to ${target}: ${value}`,
  sankeyNode: (name, value, incoming, outgoing) =>
    `${name}: ${value}, ${incoming} incoming ${incoming === 1 ? "flow" : "flows"}, ${outgoing} outgoing ${outgoing === 1 ? "flow" : "flows"}`,
};

/** What the `messages` prop of a flow chart root takes: the shared chart strings and the flow chart ones. */
export type FlowChartMessagesInput = ChartMessagesInput &
  Partial<FlowChartMessages>;

/** Flow chart strings: the English defaults, with the root's `messages` entries on top. */
export function useFlowChartMessages(): FlowChartMessages {
  return useChartFamilyMessages(flowChartMessages);
}
