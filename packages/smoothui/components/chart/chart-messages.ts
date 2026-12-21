/** The strings every chart reads. Pass your own to a root's `messages` prop to translate them. */
export interface ChartMessages {
  /** The live announcement for the active point: its label, then its values. */
  activePoint: (label: string, values: string) => string;
  /** Role description and fallback accessible name of a chart. */
  chart: string;
  /** Title of the empty state. */
  empty: string;
  /** Title of the error state. */
  error: string;
  /** Read after the chart name: how to move between points with the keyboard. */
  keyboardHint: string;
  /** Accessible name of the legend list. */
  legend: string;
  /** Label of the loading state. */
  loading: string;
  /** Label of the bucket that groups the smallest slices. */
  other: string;
  /** Label of the retry button of the error state. */
  retry: string;
}

/** English defaults. */
export const chartMessages: ChartMessages = {
  activePoint: (label, values) => `${label}: ${values}`,
  chart: "Chart",
  empty: "No data to show",
  error: "The chart could not load",
  keyboardHint:
    "Use the arrow keys to move between points, Home and End to jump to the first and last.",
  legend: "Series",
  loading: "Loading chart",
  other: "Other",
  retry: "Try again",
};
