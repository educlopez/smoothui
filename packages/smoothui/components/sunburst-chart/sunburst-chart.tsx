"use client";

import {
  type ChartColor,
  isChartColor,
  paletteColor,
  useRevealProgress,
  useTweenedNumbers,
} from "@repo/smoothui/components/chart";
import {
  formatShare,
  PolarFrame,
  type PolarRootProps,
  usePolarFrame,
  withPolarMessages,
} from "@repo/smoothui/components/polar-chart";
import * as React from "react";
import {
  type SunburstBreadcrumbItem,
  type SunburstContextValue,
  type SunburstDrawnArc,
  SunburstProvider,
} from "./sunburst-context";
import {
  buildArcs,
  type SunburstArc,
  type SunburstFocus,
  type SunburstNode,
} from "./sunburst-partition";

/**
 * A hierarchy as nested rings, with zoom into a branch, a breadcrumb and keyboard navigation between segments.
 * Use it for parts of a whole across two or three levels, such as budget by area and team. Choose PieChart for a single level.
 */
export interface SunburstChartProps extends Omit<PolarRootProps, "onFocus"> {
  /** Draw the rings with a reveal. Defaults to true; off under reduced motion. */
  animate?: boolean;
  /** Reveal duration in milliseconds. Defaults to the chart reveal duration. */
  animationDuration?: number;
  /** The tree. Its root is the centre; every other node is a segment. */
  data: SunburstNode;
  /** Scales the ring-by-ring stagger of the reveal; 0 reveals every ring together. Defaults to 1. */
  enterStaggerScale?: number;
  /** Id of the node zoomed into, when controlled (ids come from `buildArcs`). */
  focusId?: string;
  /** How far each segment on the active path grows outward, in pixels. Defaults to 8. */
  hoverPop?: number;
  /** Called when a click, the centre, the breadcrumb or the keyboard changes the focus. */
  onFocusChange?: (focusId: string) => void;
  /** Room kept inside the box for the hover growth, in pixels. Defaults to `hoverPop` × the deepest level. */
  padding?: number;
  /** Changing it replays the enter animation. Defaults to 0. */
  playKey?: number;
}

const TAU = 2 * Math.PI;

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

/**
 * Hierarchical data as rings around a centre: each ring a level, each segment's angle its share of its parent.
 * Selecting a segment with children zooms into it; the centre, the breadcrumb and Escape zoom back out.
 */
function SunburstChartRoot({
  data,
  playKey = 0,
  focusId: focusIdProp,
  onFocusChange,
  hoverPop = 8,
  padding,
  animate = true,
  animationDuration,
  enterStaggerScale = 1,
  size,
  height,
  aspectRatio,
  hoveredIndex,
  onHoverChange,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  locale,
  valueFormat,
  formatValue,
  children,
  ...props
}: SunburstChartProps) {
  const frame = usePolarFrame("sunburst-chart", {
    aspectRatio,
    formatValue,
    height,
    locale,
    revealMs: animationDuration,
    size,
    valueFormat,
  });
  const { messages, motion, format, width, height: plotHeight } = frame;
  const layout = React.useMemo(() => buildArcs(data), [data]);
  const { arcs, maxDepth, focusById, rootId } = layout;

  const [innerFocus, setInnerFocus] = React.useState<string>(rootId);
  const requestedFocus = focusIdProp ?? innerFocus;
  const focus: SunburstFocus = focusById[requestedFocus] ??
    focusById[rootId] ?? {
      depth: 0,
      hasChildren: false,
      id: rootId,
      name: rootId,
      parentId: null,
      value: 0,
      x0: 0,
      x1: 1,
    };
  const zoomTo = React.useCallback(
    (id: string) => {
      if (!focusById[id]) {
        return;
      }
      if (focusIdProp === undefined) {
        setInnerFocus(id);
      }
      onFocusChange?.(id);
    },
    [focusById, focusIdProp, onFocusChange],
  );

  const [innerHovered, setInnerHovered] = React.useState<number | null>(null);
  const activeIndex = hoveredIndex === undefined ? innerHovered : hoveredIndex;
  const setHoveredIndex = React.useCallback(
    (index: number | null) => {
      if (hoveredIndex === undefined) {
        setInnerHovered(index);
      }
      onHoverChange?.(index);
    },
    [hoveredIndex, onHoverChange],
  );

  const levels = Math.max(1, maxDepth - (focus?.depth ?? 0));
  const pad = padding ?? hoverPop * Math.max(1, maxDepth);
  const radius = Math.max(0, Math.min(width, plotHeight) / 2 - pad);
  const ringWidth = radius / (levels + 1);

  // Target geometry relative to the focus: angles stretched to the focus span, depths shifted to start at ring 1.
  const target = React.useMemo(() => {
    const span = focus ? focus.x1 - focus.x0 : 1;
    const depth = focus?.depth ?? 0;
    return arcs.map((arc) => {
      const a0 = clamp01((arc.x0 - (focus?.x0 ?? 0)) / (span || 1)) * TAU;
      const a1 = clamp01((arc.x1 - (focus?.x0 ?? 0)) / (span || 1)) * TAU;
      const rel = arc.depth - depth;
      const r0 = rel <= 0 ? Math.max(0, rel + 1) * ringWidth : rel * ringWidth;
      const r1 = rel <= 0 ? r0 : (rel + 1) * ringWidth;
      return [a0, a1, r0, r1];
    });
  }, [arcs, focus, ringWidth]);
  const tweened = useTweenedNumbers(target.flat(), motion.replace);
  const revealProgress = useRevealProgress(
    motion.reveal,
    status === "ready" && animate,
    playKey,
  );

  const hoverArc = activeIndex === null ? undefined : arcs[activeIndex];
  const hoverPath = React.useMemo(
    () => new Set(hoverArc ? [...hoverArc.ancestorIds, hoverArc.id] : []),
    [hoverArc],
  );
  const hoverRel = hoverArc && focus ? hoverArc.depth - focus.depth : 0;
  const stagger = 0.5 * Math.max(0, enterStaggerScale);

  const drawn: SunburstDrawnArc[] = arcs.map((arc, i) => {
    const [ta0, ta1, tr0, tr1] = target[i];
    const a0 = tweened[i * 4] ?? ta0;
    const a1 = tweened[i * 4 + 1] ?? ta1;
    let r0 = tweened[i * 4 + 2] ?? tr0;
    let r1 = tweened[i * 4 + 3] ?? tr1;
    const rel = arc.depth - (focus?.depth ?? 0);
    const inFocus =
      !focus || arc.id === focus.id || arc.ancestorIds.includes(focus.id);
    const visible = rel >= 1 && inFocus && ta1 - ta0 > 1e-6;
    if (hoverArc && visible && rel >= 1) {
      if (hoverPath.has(arc.id)) {
        r0 += (rel - 1) * hoverPop;
        r1 += rel * hoverPop;
      } else if (arc.ancestorIds.includes(hoverArc.id)) {
        r0 += hoverRel * hoverPop;
        r1 += hoverRel * hoverPop;
      }
    }
    const ringReveal = clamp01(
      revealProgress * (1 + stagger) -
        (stagger * (Math.max(1, rel) - 1)) / Math.max(1, levels - 1),
    );
    const sweep = ringReveal * TAU;
    return {
      endAngle: Math.min(a1, sweep),
      innerRadius: r0,
      outerRadius: r1,
      relativeDepth: rel,
      reveal: ringReveal,
      startAngle: Math.min(a0, sweep),
      visible,
    };
  });

  const colorFor = React.useCallback(
    (arcIndex: number): ChartColor => {
      const arc = arcs[arcIndex];
      if (arc && isChartColor(arc.color)) {
        return arc.color;
      }
      return paletteColor(arc?.branchIndex ?? arcIndex);
    },
    [arcs],
  );

  const breadcrumb: SunburstBreadcrumbItem[] = React.useMemo(() => {
    const trail: SunburstBreadcrumbItem[] = [];
    let node: SunburstFocus | undefined = focus;
    while (node) {
      trail.unshift({
        id: node.id,
        isCurrent: node.id === focus?.id,
        label: node.name,
      });
      node = node.parentId ? focusById[node.parentId] : undefined;
    }
    return trail;
  }, [focus, focusById]);

  const context: SunburstContextValue = {
    arcs,
    breadcrumb,
    chartId: frame.chartId,
    colorFor,
    drawn,
    focus,
    focusById,
    format,
    hoveredIndex: activeIndex,
    hoverPath,
    interactive,
    maxDepth,
    messages,
    motion,
    radius,
    revealProgress,
    ringWidth,
    rootId,
    setHoveredIndex,
    zoomTo,
  };

  // Keyboard: siblings with left and right, children and parents with down and up, Enter zooms in, Escape out.
  const visibleArcs = arcs.filter((_, i) => drawn[i].visible);
  const childrenOf = (id: string) =>
    visibleArcs.filter((a) => a.parentId === id);
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    const current: SunburstArc | undefined =
      activeIndex !== null && drawn[activeIndex]?.visible
        ? arcs[activeIndex]
        : undefined;
    const handled = () => event.preventDefault();
    if (!current) {
      if (
        [
          "ArrowRight",
          "ArrowLeft",
          "ArrowDown",
          "ArrowUp",
          "Home",
          "End",
        ].includes(key)
      ) {
        const first = childrenOf(focus.id);
        const pick =
          key === "ArrowLeft" || key === "End" ? first.at(-1) : first[0];
        if (pick) {
          handled();
          setHoveredIndex(pick.arcIndex);
        }
        return;
      }
      if (key === "Escape" && focus.parentId) {
        handled();
        zoomTo(focus.parentId);
      }
      return;
    }
    const siblings = childrenOf(current.parentId ?? focus.id);
    const position = siblings.findIndex((s) => s.arcIndex === current.arcIndex);
    if (key === "ArrowRight" || key === "ArrowLeft") {
      handled();
      const step = key === "ArrowRight" ? 1 : -1;
      const next =
        siblings[(position + step + siblings.length) % siblings.length];
      if (next) {
        setHoveredIndex(next.arcIndex);
      }
    } else if (key === "Home" || key === "End") {
      handled();
      const next = key === "Home" ? siblings[0] : siblings.at(-1);
      if (next) {
        setHoveredIndex(next.arcIndex);
      }
    } else if (key === "ArrowDown") {
      handled();
      const [child] = childrenOf(current.id);
      if (child) {
        setHoveredIndex(child.arcIndex);
      }
    } else if (key === "ArrowUp") {
      handled();
      if (current.parentId && current.parentId !== focus.id) {
        const parent = arcs.find((a) => a.id === current.parentId);
        if (parent) {
          setHoveredIndex(parent.arcIndex);
        }
      }
    } else if (key === "Enter" || key === " ") {
      handled();
      if (current.hasChildren) {
        zoomTo(current.id);
        const child = arcs.find((a) => a.parentId === current.id);
        setHoveredIndex(child ? child.arcIndex : null);
      }
    } else if (key === "Escape") {
      handled();
      if (focus.parentId) {
        const previous = arcs.find((a) => a.id === focus.id);
        zoomTo(focus.parentId);
        setHoveredIndex(previous ? previous.arcIndex : null);
      } else {
        setHoveredIndex(null);
      }
    }
  };

  const announcement = (() => {
    if (!(hoverArc && focus)) {
      return "";
    }
    const below = [...hoverArc.ancestorIds, hoverArc.id]
      .map((id) => focusById[id])
      .filter((n) => n && n.depth > focus.depth)
      .map((n) => n.name)
      .join(" / ");
    return messages.activePoint(
      below || hoverArc.name,
      `${format.value(hoverArc.value)}, ${formatShare(hoverArc.value, focus.value, format.locale)}`,
    );
  })();

  return (
    <SunburstProvider value={context}>
      <PolarFrame
        {...props}
        frame={frame}
        name="sunburst-chart"
        status={status}
        onRetry={onRetry}
        loadingLabel={loadingLabel}
        summary={summary}
        skeleton="disc"
        interactive={interactive}
        focusable={arcs.length > 0}
        hint={messages.sunburstKeyboardHint}
        announcement={announcement}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHoveredIndex(null)}
      >
        {children}
      </PolarFrame>
    </SunburstProvider>
  );
}

export type { SunburstBreadcrumbProps } from "./sunburst-breadcrumb";
// Parts of the family, so one install brings the whole chart.
export { SunburstBreadcrumb } from "./sunburst-breadcrumb";
export type { SunburstCenterProps } from "./sunburst-center";
export { SunburstCenter } from "./sunburst-center";
export type {
  SunburstBreadcrumbItem,
  SunburstContextValue,
  SunburstDrawnArc,
} from "./sunburst-context";
export { useSunburst, useSunburstBreadcrumbItems } from "./sunburst-context";
export type {
  SunburstHintProps,
  SunburstHintRenderProps,
} from "./sunburst-hint";
export { SunburstHint } from "./sunburst-hint";
export type { SunburstLabelsProps } from "./sunburst-labels";
export { SunburstLabels } from "./sunburst-labels";
export type {
  SunburstArc,
  SunburstFocus,
  SunburstLayout,
  SunburstNode,
} from "./sunburst-partition";
export { buildArcs } from "./sunburst-partition";
export type { SunburstSegmentProps } from "./sunburst-segment";
export { SunburstSegment } from "./sunburst-segment";

/** SunburstChart with its `messages` prop available to every part. */
export const SunburstChart = withPolarMessages(SunburstChartRoot);

export default SunburstChart;
