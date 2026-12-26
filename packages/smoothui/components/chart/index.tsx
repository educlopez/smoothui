"use client";

export type {
  CartesianChartProps,
  CartesianChartShellOptions,
} from "./cartesian-chart";
/**
 * The SmoothUI chart engine. A chart is a root that holds the data (LineChart, AreaChart, ...) with its parts
 * composed as children. Family roots are built on `CartesianChart`; custom parts read everything through `useChart()`.
 */
export { CartesianChart } from "./cartesian-chart";
export type { ChartA11yProps, ChartMessagesInput } from "./chart-a11y";
export {
  CHART_FOCUS_RING,
  ChartLiveRegion,
  ChartMessagesProvider,
  ChartSummary,
  chartPointerExit,
  nextIndexForKey,
  useChartMessages,
} from "./chart-a11y";
export type {
  ChartAnnotationMessages,
  FadeStops,
} from "./chart-annotation-shared";
export {
  categoryLength,
  categoryPixelOf,
  categoryStep,
  chartAnnotationMessages,
  FadeMask,
  fadeInStyle,
  hasFade,
  isContinuous,
  rowDates,
  rowIndexOf,
  useAnnotationMessages,
  useRevealed,
  valueLength,
  xValueToNumber,
} from "./chart-annotation-shared";
export type {
  ChartXAxisProps,
  ChartYAxisProps,
  ResponsiveChartLabelCount,
} from "./chart-axes";
export { ChartXAxis, ChartYAxis, resolveLabelCount } from "./chart-axes";
export type { ChartBackgroundProps } from "./chart-background";
export { ChartBackground } from "./chart-background";
export type {
  BandFadeEdges,
  BandStrokeProps,
  BollingerOptions,
  ChartBandProps,
} from "./chart-band";
export { ChartBand, withBollingerBands } from "./chart-band";
export type {
  ChartBrushLayoutProps,
  ChartBrushLayoutState,
  ChartBrushProps,
  ChartBrushSelection,
} from "./chart-brush";
export { ChartBrush, ChartBrushLayout } from "./chart-brush";
export type { ChartCalloutDirection, ChartCalloutProps } from "./chart-callout";
export { ChartCallout } from "./chart-callout";
export type { ChartCenterStatProps } from "./chart-center-stat";
export { ChartCenterStat, chartCenterSide } from "./chart-center-stat";
export type { ChartColor, ChartPaletteColor } from "./chart-colors";
export {
  CHART_CHROME,
  CHART_PALETTE,
  chartColorAlpha,
  chartColorVar,
  divergingColor,
  isChartColor,
  paletteColor,
  sequentialColor,
} from "./chart-colors";
export type {
  CartesianChartContextValue,
  ChartChildRole,
  ChartDatum,
  ChartMargin,
  ChartRoleComponent,
  ChartSeriesDescriptor,
  ChartSeriesKind,
  ChartXKind,
} from "./chart-context";
export {
  CartesianChartProvider,
  chartRoleOf,
  flattenChartChildren,
  useChart,
  useOptionalChart,
  withChartRole,
} from "./chart-context";
export type { ChartCurve, ChartCurveName } from "./chart-curves";
export { resolveCurve } from "./chart-curves";
export type { ChartDeadlineProps } from "./chart-deadline";
export { ChartDeadline } from "./chart-deadline";
export { useChartFamilyMessages } from "./chart-family-messages";
export type {
  ChartFormatProps,
  ChartFormatters,
  ChartXValue,
} from "./chart-format";
export {
  createChartFormatters,
  useChartFormat,
  useChartLocale,
} from "./chart-format";
export type { ChartGridProps } from "./chart-grid";
export { ChartGrid } from "./chart-grid";
export type {
  ChartLegendEntry,
  ChartLegendProgressProps,
  ChartLegendProps,
  ChartLegendValueProps,
} from "./chart-legend";
export {
  ChartLegend,
  ChartLegendItem,
  ChartLegendLabel,
  ChartLegendMarker,
  ChartLegendProgress,
  ChartLegendValue,
} from "./chart-legend";
export type {
  LineBackdropProps,
  LineBackdropStop,
} from "./chart-line-backdrop";
export { LineBackdrop } from "./chart-line-backdrop";
export type {
  ChartMarker,
  ChartMarkersProps,
  MarkerTooltipContentProps,
} from "./chart-markers";
export {
  ChartMarkers,
  MarkerTooltipContent,
  useActiveMarkers,
} from "./chart-markers";
export type { ChartMessages } from "./chart-messages";
export { chartMessages } from "./chart-messages";
export type { ChartMotion, ChartMotionValue } from "./chart-motion";
export {
  STAGGER_MAX_ITEMS,
  staggerDelay,
  useChartMotion,
  useInView,
  useRevealProgress,
  useTweenedNumbers,
} from "./chart-motion";
export type {
  PatternPresetName,
  PatternPresetOptions,
  PatternPresetProps,
  PatternTileProps,
} from "./chart-pattern-presets";
export {
  PATTERN_PRESET_GROUPS,
  PATTERN_PRESET_TINT,
  PATTERN_PRESETS,
  PatternPreset,
  PatternTile,
  patternPresetTile,
  renderPatternPreset,
} from "./chart-pattern-presets";
export type { ChartPatternPreset, ChartPatternProps } from "./chart-patterns";
export {
  CHART_PATTERN_PRESETS,
  ChartPattern,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";
export type {
  BuildProjectionPathOptions,
  ChartProjectionLineProps,
  ProjectionPoint,
} from "./chart-projection-line";
export {
  buildProjectionPath,
  ChartProjectionLine,
  projectionXDomain,
} from "./chart-projection-line";
export type { ChartReferenceAreaProps } from "./chart-reference-area";
export { ChartReferenceArea } from "./chart-reference-area";
export type {
  ChartSelection,
  SegmentBackgroundProps,
  SegmentLineProps,
} from "./chart-segment";
export {
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo,
  useChartSelection,
} from "./chart-segment";
export type { SeriesMarkerStyle } from "./chart-series-markers";
export { SeriesMarkers } from "./chart-series-markers";
export type { ChartFadeEdges, SeriesPoint } from "./chart-series-path";
export {
  areaPath,
  highlightWindow,
  linePath,
  resolveFadeEdges,
} from "./chart-series-path";
export type {
  ChartSkeletonShape,
  ChartStatus,
  ChartStatusProps,
} from "./chart-state";
export { ChartState } from "./chart-state";
export type {
  AxisLabelAnchor,
  AxisTickInput,
  FitXTicksOptions,
  FitYTicksOptions,
  ValueAxisTick,
} from "./chart-tick-fit";
export {
  AXIS_LABEL_FONT_SIZE,
  balanceLabelLines,
  estimateLabelWidth,
  fitXTicks,
  fitYTicks,
} from "./chart-tick-fit";
export type {
  ChartTooltipPoint,
  ChartTooltipProps,
  ChartTooltipRow,
} from "./chart-tooltip";
export { ChartTooltip } from "./chart-tooltip";
export type { ChartTrendLineProps, LeastSquaresFit } from "./chart-trend-line";
export { ChartTrendLine, leastSquares } from "./chart-trend-line";
export type {
  ChartWeekendsProps,
  WeekendOptions,
  WeekendRangeOptions,
} from "./chart-weekends";
export {
  ChartWeekends,
  computeWeekendIndexRuns,
  computeWeekendRanges,
} from "./chart-weekends";
export type {
  FormatNumberOptions,
  FormatNumberPart,
  FormatNumberStyle,
} from "./format-number";
export {
  formatNumber,
  formatNumberParts,
  useFormatNumber,
} from "./format-number";
export type { ChartDimensions } from "./use-chart-dimensions";
export {
  FALLBACK_CHART_SIZE,
  parseAspectRatio,
  useChartDimensions,
} from "./use-chart-dimensions";
export { useSeriesPoints } from "./use-chart-series-points";
