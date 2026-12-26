"use client";

import {
  CHART_CHROME,
  type ChartA11yProps,
  type ChartColor,
  type ChartFormatProps,
  type ChartFormatters,
  type ChartMargin,
  ChartMessagesProvider,
  type ChartMotion,
  ChartPattern,
  type ChartPatternPreset,
  type ChartStatusProps,
  chartColorVar,
  chartPointerExit,
  isChartColor,
  paletteColor,
  parseAspectRatio,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
  withChartRole,
} from "@repo/smoothui/components/chart";
import {
  estimateLabelWidth,
  FlowChartFrame,
  type FlowChartMessages,
  type FlowChartMessagesInput,
  splitFlowChildren,
  useFlowChartMessages,
  useFlowTooltipClassName,
} from "@repo/smoothui/components/flow-chart";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion as m, useReducedMotion } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import {
  computeSankeyLayout,
  type SankeyData,
  type SankeyLayoutLink,
  type SankeyLayoutNode,
  type SankeyNodeAlign,
} from "./sankey-layout";

/** What the pointer or the keyboard is on. A flow keeps the node it was entered from, to walk its siblings. */
export type SankeyActiveItem =
  | { kind: "node"; index: number }
  | { kind: "link"; index: number; from?: number; direction?: "in" | "out" };

export interface SankeyContextValue {
  active: SankeyActiveItem | null;
  /** Play the entrance. */
  animate: boolean;
  chartId: string;
  format: ChartFormatters;
  height: number;
  /** Nodes and links that stay at full opacity while something is active; null when nothing is. */
  highlight: { nodes: Set<number>; links: Set<number> } | null;
  innerHeight: number;
  innerWidth: number;
  interactive: boolean;
  links: SankeyLayoutLink[];
  margin: ChartMargin;
  messages: FlowChartMessages;
  motion: ChartMotion;
  /** Role of a node: its own `color`, else its category's palette position, else its column's. */
  nodeRole: (index: number) => ChartColor;
  nodes: SankeyLayoutNode[];
  overlay: HTMLDivElement | null;
  setActive: (item: SankeyActiveItem | null) => void;
  width: number;
}

const SankeyContext = React.createContext<SankeyContextValue | null>(null);

/** Everything a sankey part needs. Throws outside `SankeyChart`. */
export function useSankey(): SankeyContextValue {
  const value = React.useContext(SankeyContext);
  if (!value) {
    throw new Error("useSankey must be used inside SankeyChart.");
  }
  return value;
}

/**
 * Props of `SankeyChart`. Flows between nodes as bands whose width is the quantity, with keyboard navigation between
 * nodes and flows. Use it where a quantity goes through stages: traffic sources to pages, budget to departments. Use
 * `FunnelChart` for a single path.
 */
export interface SankeyChartProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    Omit<ChartFormatProps, "xFormat" | "formatX">,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages"> {
  /** The node or flow the pointer or keyboard is on, when controlled. */
  activeItem?: SankeyActiveItem | null;
  /** Play the entrance. Defaults to true. */
  animate?: boolean;
  /** Entrance duration in milliseconds. Defaults to the chart reveal duration; 0 under reduced motion. */
  animationDuration?: number;
  /** CSS aspect ratio when `height` is unset. Defaults to `"2 / 1"`. */
  aspectRatio?: string;
  children?: React.ReactNode;
  /** Nodes and the links between them. Links reference nodes by index or name. The graph must be acyclic. */
  data: SankeyData;
  /** Fixed height in pixels. Wins over `aspectRatio`. */
  height?: number;
  /** Turn off pointer and keyboard exploration. Defaults to true. */
  interactive?: boolean;
  /** Space around the diagram. Unset sides fit the outside node labels. */
  margin?: Partial<ChartMargin>;
  /** Replaces any of the English strings, shared (`chart`, `loading`...) or of the sankey (`sankeyNode`...). */
  messages?: FlowChartMessagesInput;
  /** Column placement of nodes. Defaults to `justify` (sinks in the last column). */
  nodeAlign?: SankeyNodeAlign;
  /** Vertical gap between nodes of a column. Defaults to 24. */
  nodePadding?: number;
  /** Node width in pixels. Defaults to 16. */
  nodeWidth?: number;
  /** Called when the active node or flow changes. */
  onActiveItemChange?: (item: SankeyActiveItem | null) => void;
}

const LABEL_GAP = 8;

/**
 * A sankey diagram: how a quantity flows between stages, such as traffic sources to pages to outcomes. Link widths
 * follow the value they carry, and a node's value is the larger of what flows in and what flows out. Compose it with
 * `SankeyLink`, `SankeyNode` and `SankeyTooltip`.
 */
export function SankeyChart({ messages, ...props }: SankeyChartProps) {
  return (
    <ChartMessagesProvider messages={messages}>
      <SankeyChartPlot {...props} />
    </ChartMessagesProvider>
  );
}

function SankeyChartPlot({
  data,
  margin: marginProp,
  animationDuration,
  animate = true,
  aspectRatio = "2 / 1",
  height,
  nodeWidth = 16,
  nodePadding = 24,
  nodeAlign = "justify",
  activeItem,
  onActiveItemChange,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  valueFormat,
  formatValue,
  locale,
  children,
  ...props
}: Omit<SankeyChartProps, "messages">) {
  const chartId = useChartId("sankey");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = React.useState<HTMLDivElement | null>(null);
  const messages = useFlowChartMessages();
  const format = useChartFormat({ formatValue, locale, valueFormat });
  const motion = useChartMotion({ revealMs: animationDuration });
  const reducedMotion = useReducedMotion() === true;
  const { width, height: measuredHeight } = useChartDimensions(containerRef, {
    aspectRatio: parseAspectRatio(aspectRatio),
    height,
  });
  const { before, after, svg, elements } = splitFlowChildren(children);

  // Outside labels: sources on the left, sinks on the right. Rotated labels need far less room.
  const nodeElement = elements.find((el) => el.type === SankeyNode);
  const nodeProps = (nodeElement?.props ?? {}) as SankeyNodeProps;
  const labelled = nodeElement !== undefined && nodeProps.showLabels !== false;
  const rotated = nodeProps.labelOrientation === "vertical";
  const totals = React.useMemo(() => {
    const incoming = new Map<string, number>();
    const outgoing = new Map<string, number>();
    const key = (ref: number | string) =>
      typeof ref === "number" ? (data.nodes[ref]?.name ?? "") : ref;
    for (const link of data.links) {
      outgoing.set(
        key(link.source),
        (outgoing.get(key(link.source)) ?? 0) + link.value,
      );
      incoming.set(
        key(link.target),
        (incoming.get(key(link.target)) ?? 0) + link.value,
      );
    }
    return { incoming, outgoing };
  }, [data]);
  const labelWidth = (names: SankeyData["nodes"]) =>
    names.length
      ? Math.min(
          220,
          Math.max(
            ...names.map((n) =>
              Math.max(
                estimateLabelWidth(n.name),
                estimateLabelWidth(
                  format.value(
                    Math.max(
                      totals.incoming.get(n.name) ?? 0,
                      totals.outgoing.get(n.name) ?? 0,
                    ),
                  ),
                ),
              ),
            ),
          ) +
            LABEL_GAP +
            4,
        )
      : 0;
  const sources = data.nodes.filter((n) => !totals.incoming.has(n.name));
  const sinks = data.nodes.filter((n) => !totals.outgoing.has(n.name));
  const sideMargin = (side: SankeyData["nodes"]) => {
    if (!labelled) {
      return 4;
    }
    return rotated ? 40 : labelWidth(side);
  };
  const margin: ChartMargin = {
    bottom: marginProp?.bottom ?? 8,
    left: marginProp?.left ?? sideMargin(sources),
    right: marginProp?.right ?? sideMargin(sinks),
    top: marginProp?.top ?? 8,
  };
  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const innerHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);

  const layout = React.useMemo(
    () =>
      computeSankeyLayout(data, {
        height: innerHeight,
        nodeAlign,
        nodePadding,
        nodeWidth,
        width: innerWidth,
      }),
    [data, innerWidth, innerHeight, nodeWidth, nodePadding, nodeAlign],
  );
  const { nodes, links } = layout;

  const categories = React.useMemo(() => {
    const order: string[] = [];
    for (const node of data.nodes) {
      if (node.category && !order.includes(node.category)) {
        order.push(node.category);
      }
    }
    return order;
  }, [data.nodes]);
  const nodeRole = React.useCallback(
    (index: number): ChartColor => {
      const node = nodes[index];
      if (!node) {
        return paletteColor(0);
      }
      if (node.datum.color) {
        return node.datum.color;
      }
      if (node.datum.category) {
        return paletteColor(categories.indexOf(node.datum.category));
      }
      return paletteColor(node.depth);
    },
    [nodes, categories],
  );

  const [innerActive, setInnerActive] = React.useState<SankeyActiveItem | null>(
    null,
  );
  const active = activeItem === undefined ? innerActive : activeItem;
  const setActive = React.useCallback(
    (item: SankeyActiveItem | null) => {
      if (activeItem === undefined) {
        setInnerActive(item);
      }
      onActiveItemChange?.(item);
    },
    [activeItem, onActiveItemChange],
  );

  const highlight = React.useMemo(() => {
    if (!active) {
      return null;
    }
    if (active.kind === "node") {
      const node = nodes[active.index];
      if (!node) {
        return null;
      }
      const linkSet = new Set([...node.incoming, ...node.outgoing]);
      const nodeSet = new Set([node.index]);
      for (const l of linkSet) {
        nodeSet.add(links[l].source);
        nodeSet.add(links[l].target);
      }
      return { links: linkSet, nodes: nodeSet };
    }
    const link = links[active.index];
    if (!link) {
      return null;
    }
    return {
      links: new Set([link.index]),
      nodes: new Set([link.source, link.target]),
    };
  }, [active, nodes, links]);

  const onPlotKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const next = nextSankeyItem(
      event.key,
      event.shiftKey,
      active,
      nodes,
      links,
    );
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActive(next);
  };

  let announcement = "";
  if (active?.kind === "node" && nodes[active.index]) {
    const node = nodes[active.index];
    announcement = messages.sankeyNode(
      node.name,
      format.value(node.value),
      node.incoming.length,
      node.outgoing.length,
    );
  } else if (active?.kind === "link" && links[active.index]) {
    const link = links[active.index];
    announcement = messages.sankeyLink(
      nodes[link.source].name,
      nodes[link.target].name,
      format.value(link.value),
    );
  }

  const context: SankeyContextValue = {
    active,
    animate: animate && !motion.reduced && !reducedMotion,
    chartId,
    format,
    height: measuredHeight,
    highlight,
    innerHeight,
    innerWidth,
    interactive,
    links,
    margin,
    messages,
    motion,
    nodeRole,
    nodes,
    overlay,
    setActive,
    width,
  };

  return (
    <SankeyContext.Provider value={context}>
      <FlowChartFrame
        {...props}
        name="sankey-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        skeleton="block"
        summary={summary}
        interactive={interactive}
        hasItems={nodes.length > 0}
        keyboardHint={messages.sankeyKeyboardHint}
        announcement={announcement}
        onPlotKeyDown={onPlotKeyDown}
        onPlotBlur={() => setActive(null)}
        containerRef={containerRef}
        onOverlay={setOverlay}
        sizeStyle={height === undefined ? { aspectRatio } : { height }}
        width={width}
        height={measuredHeight}
        before={before}
        after={after}
        svg={
          <g
            transform={`translate(${margin.left},${margin.top})`}
            {...chartPointerExit(
              interactive ? () => setActive(null) : undefined,
            )}
          >
            {svg}
          </g>
        }
      />
    </SankeyContext.Provider>
  );
}

function nodeCenter(node: SankeyLayoutNode) {
  return (node.y0 + node.y1) / 2;
}

/** Next active item after a key press, `null` to clear, or undefined when the key is not a navigation key. */
export function nextSankeyItem(
  key: string,
  shift: boolean,
  current: SankeyActiveItem | null,
  nodes: readonly SankeyLayoutNode[],
  links: readonly SankeyLayoutLink[],
): SankeyActiveItem | null | undefined {
  const navigation = [
    "ArrowRight",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "Escape",
  ];
  if (!(navigation.includes(key) && nodes.length)) {
    return;
  }
  if (key === "Escape") {
    return null;
  }
  const ordered = [...nodes].sort((a, b) => a.depth - b.depth || a.y0 - b.y0);
  if (key === "Home") {
    return { index: ordered[0].index, kind: "node" };
  }
  if (key === "End") {
    return { index: ordered.at(-1)?.index ?? ordered[0].index, kind: "node" };
  }
  if (!current) {
    return { index: ordered[0].index, kind: "node" };
  }

  if (current.kind === "node") {
    const node = nodes[current.index];
    if (!node) {
      return { index: ordered[0].index, kind: "node" };
    }
    if (shift && (key === "ArrowRight" || key === "ArrowLeft")) {
      const direction = key === "ArrowRight" ? "out" : "in";
      const list = siblingLinks(node, direction, nodes, links);
      return list.length
        ? { direction, from: node.index, index: list[0], kind: "link" }
        : current;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      const column = ordered.filter((n) => n.depth === node.depth);
      const at = column.findIndex((n) => n.index === node.index);
      const next =
        column[
          Math.min(
            column.length - 1,
            Math.max(0, at + (key === "ArrowDown" ? 1 : -1)),
          )
        ];
      return { index: next.index, kind: "node" };
    }
    const depth = node.depth + (key === "ArrowRight" ? 1 : -1);
    const column = ordered.filter((n) => n.depth === depth);
    if (!column.length) {
      return current;
    }
    const target = column.reduce((best, n) =>
      Math.abs(nodeCenter(n) - nodeCenter(node)) <
      Math.abs(nodeCenter(best) - nodeCenter(node))
        ? n
        : best,
    );
    return { index: target.index, kind: "node" };
  }

  const link = links[current.index];
  if (!link) {
    return { index: ordered[0].index, kind: "node" };
  }
  if (key === "ArrowRight") {
    return { index: link.target, kind: "node" };
  }
  if (key === "ArrowLeft") {
    return { index: link.source, kind: "node" };
  }
  const direction = current.direction ?? "out";
  const from =
    nodes[current.from ?? (direction === "out" ? link.source : link.target)];
  const list = siblingLinks(from, direction, nodes, links);
  const at = list.indexOf(link.index);
  const next =
    list[
      Math.min(
        list.length - 1,
        Math.max(0, at + (key === "ArrowDown" ? 1 : -1)),
      )
    ];
  return {
    direction,
    from: from.index,
    index: next ?? link.index,
    kind: "link",
  };
}

function siblingLinks(
  node: SankeyLayoutNode,
  direction: "in" | "out",
  nodes: readonly SankeyLayoutNode[],
  links: readonly SankeyLayoutLink[],
) {
  const list = direction === "out" ? node.outgoing : node.incoming;
  const other = (l: number) =>
    nodes[direction === "out" ? links[l].target : links[l].source];
  return [...list].sort((a, b) => nodeCenter(other(a)) - nodeCenter(other(b)));
}

/* ---------------------------------------------------------------- node */

export interface SankeyNodeProps {
  className?: string;
  /** Opacity of the other nodes while something is active. Defaults to 0.4. */
  fadedOpacity?: number;
  /** Role of every node, or any paint such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`; wins over the
   * category colours. */
  fill?: ChartColor | (string & {});
  /** Role of a node; wins over `fill`. */
  getNodeColor?: (node: SankeyLayoutNode, index: number) => ChartColor;
  /** Labels read horizontally, or rotated along the node edge. Defaults to `horizontal`. */
  labelOrientation?: "horizontal" | "vertical";
  /** Corner radius of the nodes. Defaults to 4. */
  lineCap?: number;
  /** Node names outside the nodes. Defaults to true. */
  showLabels?: boolean;
  /** Node values under the names. Defaults to true. */
  showValueLabels?: boolean;
}

// In a narrow plot the middle labels can overlap an adjacent column.
// The same details are still available in the interactive tooltip.
function nodeLabelFits(node: SankeyLayoutNode, room: number, value: string) {
  if (!(node.incoming.length && node.outgoing.length)) {
    return true;
  }
  const width = Math.max(
    estimateLabelWidth(node.name),
    estimateLabelWidth(value),
  );
  return room >= width + (node.x1 - node.x0) + LABEL_GAP;
}

function SankeyNodeImpl({
  fill,
  lineCap = 4,
  fadedOpacity = 0.4,
  showLabels = true,
  showValueLabels = true,
  labelOrientation = "horizontal",
  getNodeColor,
  className,
}: SankeyNodeProps) {
  const chart = useSankey();
  const { nodes, highlight, motion, animate, format, innerWidth } = chart;
  return (
    <g data-slot="sankey-nodes" className={className}>
      {nodes.map((node, i) => {
        const fillRole = isChartColor(fill) ? fill : undefined;
        const role =
          getNodeColor?.(node, i) ?? fillRole ?? chart.nodeRole(node.index);
        const paint =
          fill && !fillRole && !getNodeColor ? fill : chartColorVar(role);
        const faded = highlight !== null && !highlight.nodes.has(node.index);
        const isActive =
          chart.active?.kind === "node" && chart.active.index === node.index;
        const left = node.x0 < innerWidth / 2;
        const labelX = left ? node.x0 - LABEL_GAP : node.x1 + LABEL_GAP;
        const fitsLabel = nodeLabelFits(
          node,
          left ? labelX : innerWidth - labelX,
          showValueLabels ? format.value(node.value) : "",
        );
        const cy = nodeCenter(node);
        const h = Math.max(1, node.y1 - node.y0);
        return (
          <g
            key={node.index}
            opacity={faded ? fadedOpacity : 1}
            style={{ transition: `opacity ${motion.hover.duration}s` }}
            onPointerEnter={
              chart.interactive
                ? () => chart.setActive({ index: node.index, kind: "node" })
                : undefined
            }
          >
            <m.rect
              data-mark="node"
              data-index={node.index}
              data-value={node.value}
              x={node.x0}
              y={node.y0}
              width={node.x1 - node.x0}
              height={h}
              rx={Math.min(lineCap, (node.x1 - node.x0) / 2)}
              fill={paint}
              initial={animate ? { opacity: 0, scaleY: 0.95 } : false}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={{
                delay: animate ? Math.min(0.3, i * 0.03) : 0,
                duration: motion.reveal.duration * 0.55,
                ease: motion.reveal.ease,
              }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
            {isActive ? (
              <rect
                data-slot="sankey-active-node"
                x={node.x0 - 2}
                y={node.y0 - 2}
                width={node.x1 - node.x0 + 4}
                height={h + 4}
                rx={lineCap + 1}
                fill="none"
                stroke={CHART_CHROME.foreground}
                strokeWidth={1.5}
              />
            ) : null}
            {showLabels && labelOrientation === "vertical" ? (
              <g
                transform={`translate(${left ? node.x0 - 6 : node.x1 + 6},${cy}) rotate(-90)`}
                className="text-xs"
              >
                <text
                  textAnchor="middle"
                  y={verticalNameY(left, showValueLabels)}
                  fill={CHART_CHROME.foreground}
                >
                  {node.name}
                </text>
                {showValueLabels ? (
                  <text
                    textAnchor="middle"
                    y={left ? -2 : 26}
                    fill={CHART_CHROME.label}
                    className="tabular-nums"
                  >
                    {format.value(node.value)}
                  </text>
                ) : null}
              </g>
            ) : null}
            {showLabels && fitsLabel && labelOrientation !== "vertical" ? (
              <g className="text-xs">
                <text
                  x={labelX}
                  y={showValueLabels ? cy - 7 : cy}
                  textAnchor={left ? "end" : "start"}
                  dominantBaseline="central"
                  fill={CHART_CHROME.foreground}
                >
                  {node.name}
                </text>
                {showValueLabels ? (
                  <text
                    x={labelX}
                    y={cy + 8}
                    textAnchor={left ? "end" : "start"}
                    dominantBaseline="central"
                    fill={CHART_CHROME.label}
                    className="tabular-nums"
                  >
                    {format.value(node.value)}
                  </text>
                ) : null}
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** Baseline of a rotated node name: above the value on the left side, below the node on the right. */
function verticalNameY(left: boolean, withValue: boolean) {
  if (!left) {
    return 12;
  }
  return withValue ? -16 : -4;
}

/** The nodes of a SankeyChart, with their names and values outside. */
export const SankeyNode = withChartRole(SankeyNodeImpl, {});

/* ---------------------------------------------------------------- link */

export interface SankeyLinkProps {
  className?: string;
  /** Opacity of the other links while something is active. Defaults to 0.1. */
  fadedOpacity?: number;
  /** Role of a link; wins over the gradient. */
  getLinkColor?: (link: SankeyLayoutLink, index: number) => ChartColor;
  /** Pattern drawn over a link, or null for none. */
  getLinkPattern?: (
    link: SankeyLayoutLink,
    index: number,
  ) => ChartPatternPreset | null;
  /** Node roles for the gradient; pass the same function as `SankeyNode`. */
  getNodeColor?: (node: SankeyLayoutNode, index: number) => ChartColor;
  /** One role for every link, or any paint such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`; wins over
   * the gradient. */
  stroke?: ChartColor | (string & {});
  /** Opacity of the links. Defaults to 0.45. */
  strokeOpacity?: number;
  /** A gradient from the source node's role to the target node's. Defaults to true. */
  useGradient?: boolean;
}

function SankeyLinkImpl({
  stroke,
  strokeOpacity = 0.45,
  fadedOpacity = 0.1,
  useGradient = true,
  getNodeColor,
  getLinkColor,
  getLinkPattern,
  className,
}: SankeyLinkProps) {
  const chart = useSankey();
  const { links, nodes, highlight, motion, animate, chartId } = chart;
  const roleOf = (index: number) =>
    getNodeColor?.(nodes[index], index) ?? chart.nodeRole(index);
  return (
    <g data-slot="sankey-links" className={className} fill="none">
      <defs>
        {links.map((link, i) => {
          const pattern = getLinkPattern?.(link, i);
          return (
            <React.Fragment key={link.index}>
              {useGradient && !stroke && !getLinkColor ? (
                <linearGradient
                  id={`${chartId}-link-${i}`}
                  gradientUnits="userSpaceOnUse"
                  x1={link.x0}
                  x2={link.x1}
                  y1={0}
                  y2={0}
                >
                  <stop
                    offset="0"
                    stopColor={chartColorVar(roleOf(link.source))}
                  />
                  <stop
                    offset="1"
                    stopColor={chartColorVar(roleOf(link.target))}
                  />
                </linearGradient>
              ) : null}
              {pattern ? (
                <ChartPattern
                  id={`${chartId}-link-pattern-${i}`}
                  preset={pattern}
                  color={roleOf(link.target)}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </defs>
      {links.map((link, i) => {
        const linkRole = getLinkColor?.(link, i);
        let paint = chartColorVar(roleOf(link.source));
        if (linkRole) {
          paint = chartColorVar(linkRole);
        } else if (stroke) {
          paint = isChartColor(stroke) ? chartColorVar(stroke) : stroke;
        } else if (useGradient) {
          paint = `url(#${chartId}-link-${i})`;
        }
        const faded = highlight !== null && !highlight.links.has(link.index);
        const isActive =
          chart.active?.kind === "link" && chart.active.index === link.index;
        let opacity = strokeOpacity;
        if (faded) {
          opacity = fadedOpacity;
        } else if (isActive || highlight !== null) {
          opacity = Math.min(1, strokeOpacity + 0.3);
        }
        const pattern = getLinkPattern?.(link, i);
        const common = {
          d: link.path,
          onPointerEnter: chart.interactive
            ? () => chart.setActive({ index: link.index, kind: "link" })
            : undefined,
          strokeWidth: link.width,
        };
        return (
          <g
            key={link.index}
            style={{ transition: `opacity ${motion.hover.duration}s` }}
          >
            {animate ? (
              <m.path
                {...common}
                data-mark="link"
                data-source={link.source}
                data-target={link.target}
                data-value={link.value}
                stroke={paint}
                strokeOpacity={opacity}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  delay: motion.reveal.duration * 0.2 + Math.min(0.3, i * 0.02),
                  duration: motion.reveal.duration * 0.8,
                  ease: motion.reveal.ease,
                }}
              />
            ) : (
              <path
                {...common}
                data-mark="link"
                data-source={link.source}
                data-target={link.target}
                data-value={link.value}
                stroke={paint}
                strokeOpacity={opacity}
              />
            )}
            {pattern ? (
              <path
                d={link.path}
                strokeWidth={link.width}
                stroke={`url(#${chartId}-link-pattern-${i})`}
                strokeOpacity={faded ? fadedOpacity : 0.6}
                pointerEvents="none"
              />
            ) : null}
            {isActive ? (
              <path
                data-slot="sankey-active-link"
                d={link.path}
                strokeWidth={link.width + 3}
                stroke={CHART_CHROME.foreground}
                strokeOpacity={0.25}
                pointerEvents="none"
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** The flows of a SankeyChart, as wide as their value, coloured from source to target. */
export const SankeyLink = withChartRole(SankeyLinkImpl, {});

/* ---------------------------------------------------------------- tooltip */

export interface SankeyTooltipNodeProps {
  color: ChartColor;
  formatValue: (value: number) => string;
  incoming: SankeyLayoutLink[];
  node: SankeyLayoutNode;
  outgoing: SankeyLayoutLink[];
}

export interface SankeyTooltipLinkProps {
  formatValue: (value: number) => string;
  link: SankeyLayoutLink;
  source: SankeyLayoutNode;
  target: SankeyLayoutNode;
}

export interface SankeyTooltipProps {
  className?: string;
  /** Fade the panel out when hover ends; false hides it at once. Defaults to true. */
  exit?: boolean;
  /** Formats values; defaults to the chart's formatter. */
  formatValue?: (value: number) => string;
  /** Replaces the content of a link's panel. */
  linkContent?: (props: SankeyTooltipLinkProps) => React.ReactNode;
  /** Replaces the content of a node's panel. */
  nodeContent?: (props: SankeyTooltipNodeProps) => React.ReactNode;
}

function SankeyTooltipImpl({
  nodeContent,
  linkContent,
  formatValue,
  exit = true,
  className,
}: SankeyTooltipProps) {
  const chart = useSankey();
  const panelClassName = useFlowTooltipClassName(className);
  const { active, nodes, links, margin, innerWidth, motion, overlay } = chart;
  if (!overlay) {
    return null;
  }
  const valueText = formatValue ?? chart.format.value;
  let content: React.ReactNode = null;
  let left = 0;
  let top = 0;
  let flip = false;
  if (active?.kind === "node" && nodes[active.index]) {
    const node = nodes[active.index];
    const color = chart.nodeRole(node.index);
    flip = node.x0 > innerWidth / 2;
    left = margin.left + (flip ? node.x0 - 12 : node.x1 + 12);
    top = margin.top + nodeCenter(node);
    const incoming = node.incoming.map((l) => links[l]);
    const outgoing = node.outgoing.map((l) => links[l]);
    content = nodeContent ? (
      nodeContent({ color, formatValue: valueText, incoming, node, outgoing })
    ) : (
      <>
        <p className="mb-1 flex items-center gap-2 font-medium">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: chartColorVar(color) }}
          />
          {node.name}
        </p>
        <p className="font-medium tabular-nums">{valueText(node.value)}</p>
      </>
    );
  } else if (active?.kind === "link" && links[active.index]) {
    const link = links[active.index];
    const source = nodes[link.source];
    const target = nodes[link.target];
    left = margin.left + (link.x0 + link.x1) / 2;
    top = margin.top + (link.y0 + link.y1) / 2;
    content = linkContent ? (
      linkContent({ formatValue: valueText, link, source, target })
    ) : (
      <>
        <p className="mb-1 font-medium text-muted-foreground">
          {chart.messages.sankeyFlow}
        </p>
        <p className="flex items-center gap-2">
          <span>
            {source.name} → {target.name}
          </span>
          <span className="ms-auto ps-3 font-medium tabular-nums">
            {valueText(link.value)}
          </span>
        </p>
      </>
    );
  }
  const still = motion.reduced;
  const transition = still
    ? { duration: 0 }
    : { duration: motion.tooltip.duration, ease: motion.tooltip.ease };
  const isLink = active?.kind === "link";
  // When neither side can fit the 9rem panel, center it over the plot.
  const centerPanel = chart.width < 2 * (144 + 12);
  if (centerPanel) {
    left = chart.width / 2;
  }
  return createPortal(
    <AnimatePresence>
      {content ? (
        <m.div
          key="sankey-tooltip"
          data-slot="sankey-tooltip"
          aria-hidden="true"
          initial={{ opacity: still ? 1 : 0, x: left, y: top }}
          animate={{ opacity: 1, x: left, y: top }}
          exit={
            exit && !still
              ? { opacity: 0, transition }
              : { opacity: 0, transition: { duration: 0 } }
          }
          transition={transition}
          className={cn(
            panelClassName,
            "-translate-y-1/2",
            centerPanel
              ? "wrap-anywhere min-w-[min(9rem,100%)] max-w-[min(16rem,100%)]"
              : "whitespace-nowrap",
            isLink || centerPanel
              ? "-translate-x-1/2"
              : flip && "-translate-x-full",
          )}
        >
          {content}
        </m.div>
      ) : null}
    </AnimatePresence>,
    overlay,
  );
}

/** The name and value of the node or flow under the pointer or the keyboard. */
export const SankeyTooltip = withChartRole(SankeyTooltipImpl, {});

export default SankeyChart;
