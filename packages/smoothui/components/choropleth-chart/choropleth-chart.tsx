"use client";

import {
  CHART_FOCUS_RING,
  type ChartA11yProps,
  type ChartFormatProps,
  ChartLiveRegion,
  type ChartMargin,
  ChartMessagesProvider,
  ChartState,
  type ChartStatusProps,
  ChartSummary,
  flattenChartChildren,
  nextIndexForKey,
  parseAspectRatio,
  useChartDimensions,
  useChartFormat,
  useChartId,
  useChartMotion,
  useRevealProgress,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import { type GeoPermissibleObjects, geoMercator, geoPath } from "d3-geo";
import {
  type AnimationPlaybackControls,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import * as React from "react";
import {
  type ChoroplethActive,
  type ChoroplethContextValue,
  type ChoroplethFeatureEntry,
  ChoroplethProvider,
  choroplethLayerOf,
} from "./choropleth-context";
import {
  type ChoroplethCameraTransform,
  type ChoroplethFeatureCollection,
  type ChoroplethFeatureData,
  type ChoroplethTransformMatrix,
  cameraForBounds,
  cameraForPoint,
  cameraFromMatrix,
  defaultFeatureName,
  defaultFeatureValue,
  featureKey,
  keyboardOrder,
  largestPart,
  lerpCamera,
  sameCamera,
  zoomCameraAround,
} from "./choropleth-geometry";
import {
  type ChoroplethMessagesInput,
  useChoroplethMessages,
} from "./choropleth-messages";

/** Camera when the map is zoomed out. `pointer` swings from a west to an east view as the pointer crosses the map. */
export interface ChoroplethOverviewView {
  /** Lean back in degrees. Defaults to 0. */
  tilt?: number;
  view?: "flat" | "west" | "east" | "pointer";
  /** Side-to-side rotation in degrees. Defaults to 18. */
  yaw?: number;
}

/** Camera after focusing a target. `auto` looks from the side of the map the target is on. */
export interface ChoroplethFocusView {
  tilt?: number;
  view?: "flat" | "west" | "east" | "auto";
  yaw?: number;
}

/** 3D camera of the map: one view zoomed out, one focused, both moving with the zoom flight. */
export interface ChoroplethPerspective {
  /** CSS perspective distance in pixels; lower is more dramatic. Defaults to 1600. */
  depth?: number;
  /** Fade the map into the chart edges, as % per side. Defaults to 0. */
  edgeFade?: number;
  focus?: ChoroplethFocusView;
  overview?: ChoroplethOverviewView;
}

export interface ChoroplethZoomTransition {
  /** Flight duration in milliseconds. Defaults to the chart reveal duration. */
  duration?: number;
  /** Cubic-bezier of the flight. Defaults to the chart reveal easing. */
  ease?: [number, number, number, number];
}

/**
 * Props of `ChoroplethChart`. A map whose regions are shaded by a value, from a GeoJSON FeatureCollection, with zoom,
 * panning, markers, a dot grid variant and keyboard navigation between regions. Use it when the geography is the
 * message: by country, region or province. Use a bar chart when the ranking matters more than the place.
 */
export interface ChoroplethChartProps
  extends Omit<React.ComponentProps<"div">, "children" | "translate">,
    Pick<ChartFormatProps, "valueFormat" | "formatValue" | "locale">,
    ChartStatusProps,
    Omit<ChartA11yProps, "messages"> {
  /** Fade-in duration of the map in milliseconds. Defaults to the chart reveal duration; 0 under reduced motion. */
  animationDuration?: number;
  /** CSS aspect ratio, used when `height` is unset. Defaults to `"16 / 9"`. */
  aspectRatio?: string;
  /** Centre `[longitude, latitude]`. Defaults to `[0, 20]` when `scale` or `translate` is set. */
  center?: [number, number];
  children?: React.ReactNode;
  /** Click (or Enter on) a region or marker to fly the camera to it; click it again, the empty map, or press Escape to fly back. */
  clickToZoom?: boolean;
  /** GeoJSON FeatureCollection of the regions to draw. */
  data: ChoroplethFeatureCollection;
  /** Largest camera scale when focusing a region. Defaults to 6. */
  focusMaxZoom?: number;
  /** Name of a region in the announcement and the tooltip. Defaults to `properties.name`. */
  getFeatureName?: (feature: ChoroplethFeatureData, index: number) => string;
  /** Value of a region in the announcement, the tooltip and the default colour scale. Defaults to `properties.value`. */
  getFeatureValue?: (
    feature: ChoroplethFeatureData,
    index: number
  ) => number | null | undefined;
  /** Fixed height in pixels. Wins over `aspectRatio`. */
  height?: number;
  /** Initial camera. Only the uniform scale and the translation apply. */
  initialZoom?: ChoroplethTransformMatrix;
  /** Turn off pointer and keyboard exploration. Defaults to true. */
  interactive?: boolean;
  /** Space around the map. Defaults to 0 on every side. */
  margin?: Partial<ChartMargin>;
  /** Replaces any of the English strings, shared (`chart`, `loading`...) or of the map (`map`, `noData`...). */
  messages?: ChoroplethMessagesInput;
  /** 3D camera. Flat when unset. */
  perspective?: ChoroplethPerspective;
  /** Mercator scale. With `scale`, `center` and `translate` all unset, the map fits the data. */
  scale?: number;
  /** Translate offset `[x, y]` in pixels. Defaults to the centre of the plot. */
  translate?: [number, number];
  /** Wheel zoom and drag to pan. Defaults to false. */
  zoomEnabled?: boolean;
  /** Largest zoom scale for wheel and keys. Defaults to 4. */
  zoomMax?: number;
  /** Smallest zoom scale. Defaults to 0.5. */
  zoomMin?: number;
  /** Duration and easing of camera flights and angle changes; instant under reduced motion. */
  zoomTransition?: ChoroplethZoomTransition;
}

const KEY_ZOOM_FACTOR = 1.5;

/** Up and down move through regions like left and right. */
const VERTICAL_TO_HORIZONTAL: Record<string, string> = {
  ArrowDown: "ArrowRight",
  ArrowUp: "ArrowLeft",
};

/** Rotation of a side view: west turns one way, east the other, anything else stays flat. */
function sideYaw(view: string, yaw: number) {
  if (view === "west") {
    return yaw;
  }
  return view === "east" ? -yaw : 0;
}
const DRAG_THRESHOLD = 3;
const WHEEL_SENSITIVITY = 0.002;
const FIT_PADDING = 4;
const DEFAULT_DEPTH = 1600;

/**
 * A map whose regions are coloured by value. Pass a GeoJSON FeatureCollection; compose `ChoroplethFeature` (or
 * `ChoroplethDotGrid`), `ChoroplethGraticule`, `ChoroplethMarker`, `ChoroplethBackground` and `ChoroplethTooltip`
 * as children.
 */
export function ChoroplethChart({ messages, ...props }: ChoroplethChartProps) {
  return (
    <ChartMessagesProvider messages={messages}>
      <ChoroplethChartPlot {...props} />
    </ChartMessagesProvider>
  );
}

function ChoroplethChartPlot({
  data,
  margin: marginProp,
  animationDuration,
  height,
  aspectRatio = "16 / 9",
  scale,
  center,
  translate,
  zoomEnabled = false,
  zoomMin = 0.5,
  zoomMax = 4,
  initialZoom,
  clickToZoom = false,
  focusMaxZoom = 6,
  zoomTransition,
  perspective,
  getFeatureName,
  getFeatureValue,
  interactive = true,
  status = "ready",
  onRetry,
  loadingLabel,
  summary,
  valueFormat,
  formatValue,
  locale,
  className,
  style,
  children,
  ...props
}: Omit<ChoroplethChartProps, "messages">) {
  const messages = useChoroplethMessages();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const ratio = parseAspectRatio(aspectRatio);
  const { width, height: measuredHeight } = useChartDimensions(containerRef, {
    aspectRatio: ratio,
    height,
  });
  const chartMotion = useChartMotion({ revealMs: animationDuration });
  const reducedMotion = useReducedMotion() === true;
  const motionValues = React.useMemo(
    () =>
      reducedMotion && !chartMotion.reduced
        ? { ...chartMotion, reduced: true }
        : chartMotion,
    [chartMotion, reducedMotion]
  );
  const emphasize = useChartMotion().reveal;
  const format = useChartFormat({ formatValue, locale, valueFormat });
  const chartId = useChartId("choropleth");
  const summaryId = `${chartId}-summary`;
  const hintId = `${chartId}-hint`;

  const margin: ChartMargin = {
    bottom: marginProp?.bottom ?? 0,
    left: marginProp?.left ?? 0,
    right: marginProp?.right ?? 0,
    top: marginProp?.top ?? 0,
  };
  const plotWidth = Math.max(0, width - margin.left - margin.right);
  const plotHeight = Math.max(0, measuredHeight - margin.top - margin.bottom);

  const rawFeatures = React.useMemo(
    () => (Array.isArray(data?.features) ? data.features : []),
    [data]
  );
  const _centerKey = center ? center.join(",") : "";
  const _translateKey = translate ? translate.join(",") : "";

  const projection = React.useMemo(() => {
    const p = geoMercator();
    const fit =
      scale === undefined && center === undefined && translate === undefined;
    if (fit && rawFeatures.length && plotWidth > 0 && plotHeight > 0) {
      p.fitExtent(
        [
          [FIT_PADDING, FIT_PADDING],
          [plotWidth - FIT_PADDING, plotHeight - FIT_PADDING],
        ],
        {
          features: rawFeatures,
          type: "FeatureCollection",
        } as unknown as GeoPermissibleObjects
      );
    } else {
      p.scale(scale ?? plotWidth / (2 * Math.PI))
        .center(center ?? [0, 20])
        .translate(translate ?? [plotWidth / 2, plotHeight / 2]);
    }
    return p;
    // `centerKey` and `translateKey` stand for the tuples.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawFeatures, plotWidth, plotHeight, scale, center, translate]);
  const path = React.useMemo(() => geoPath(projection), [projection]);

  const features = React.useMemo<ChoroplethFeatureEntry[]>(
    () =>
      rawFeatures.map((feature, index) => {
        const object = feature as GeoPermissibleObjects;
        const value = getFeatureValue
          ? getFeatureValue(feature, index)
          : defaultFeatureValue(feature);
        return {
          centroid: path.centroid(object) as [number, number],
          d: path(object) ?? "",
          feature,
          index,
          key: featureKey(feature, index),
          name: getFeatureName
            ? getFeatureName(feature, index)
            : defaultFeatureName(feature, index),
          value:
            typeof value === "number" && Number.isFinite(value) ? value : null,
        };
      }),
    [rawFeatures, path, getFeatureName, getFeatureValue]
  );
  const order = React.useMemo(
    () => keyboardOrder(features.map((f) => f.centroid)),
    [features]
  );
  const valueExtent = React.useMemo<[number, number] | null>(() => {
    const values = features
      .map((f) => f.value)
      .filter((v): v is number => v !== null);
    if (!values.length) {
      return null;
    }
    return [Math.min(...values), Math.max(...values)];
  }, [features]);

  // Camera.
  const initialCamera = React.useMemo(
    () => cameraFromMatrix(initialZoom),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      initialZoom?.scaleX,
      initialZoom?.scaleY,
      initialZoom?.translateX,
      initialZoom?.translateY,
      initialZoom,
    ]
  );
  const [camera, setCamera] =
    React.useState<ChoroplethCameraTransform>(initialCamera);
  const cameraRef = React.useRef(camera);
  React.useLayoutEffect(() => {
    cameraRef.current = camera;
  }, [camera]);
  const [focusedKey, setFocusedKey] = React.useState<string | null>(null);
  const flight = React.useRef<AnimationPlaybackControls | null>(null);
  const cameraTransition = React.useMemo(() => {
    let { duration } = emphasize;
    if (motionValues.reduced) {
      duration = 0;
    } else if (zoomTransition?.duration !== undefined) {
      duration = Math.max(0, zoomTransition.duration) / 1000;
    }
    const ease = (zoomTransition?.ease ?? emphasize.ease) as [
      number,
      number,
      number,
      number,
    ];
    return { duration, ease };
  }, [
    motionValues.reduced,
    zoomTransition?.duration,
    zoomTransition?.ease,
    emphasize.duration,
    emphasize.ease,
  ]);

  const flyTo = React.useCallback(
    (target: ChoroplethCameraTransform, instant = false) => {
      flight.current?.stop();
      const from = cameraRef.current;
      if (
        instant ||
        cameraTransition.duration <= 0 ||
        sameCamera(from, target)
      ) {
        setCamera(target);
        return;
      }
      flight.current = animate(0, 1, {
        duration: cameraTransition.duration,
        ease: cameraTransition.ease,
        onUpdate: (t) => setCamera(lerpCamera(from, target, t)),
      });
    },
    [cameraTransition]
  );
  React.useEffect(() => () => flight.current?.stop(), []);

  const focusFeature = React.useCallback(
    (indexOrKey: number | string) => {
      const entry =
        typeof indexOrKey === "number"
          ? features[indexOrKey]
          : features.find((f) => f.key === indexOrKey);
      if (!entry) {
        return;
      }
      const bounds = path.bounds(largestPart(entry.feature, path));
      if (!bounds.every((p) => p.every(Number.isFinite))) {
        return;
      }
      setFocusedKey(entry.key);
      flyTo(
        cameraForBounds(
          bounds as [[number, number], [number, number]],
          plotWidth,
          plotHeight,
          focusMaxZoom
        )
      );
    },
    [features, path, flyTo, plotWidth, plotHeight, focusMaxZoom]
  );
  const focusPoint = React.useCallback(
    (coordinates: [number, number], key?: string) => {
      const point = projection(coordinates);
      if (!point) {
        return;
      }
      setFocusedKey(key ?? coordinates.join(","));
      flyTo(
        cameraForPoint(
          point,
          plotWidth,
          plotHeight,
          Math.min(focusMaxZoom, Math.max(2, focusMaxZoom / 2))
        )
      );
    },
    [projection, flyTo, plotWidth, plotHeight, focusMaxZoom]
  );
  const reset = React.useCallback(() => {
    setFocusedKey(null);
    flyTo(initialCamera);
  }, [flyTo, initialCamera]);
  const zoomBy = React.useCallback(
    (factor: number) => {
      const max = focusedKey ? Math.max(zoomMax, focusMaxZoom) : zoomMax;
      flyTo(
        zoomCameraAround(
          cameraRef.current,
          factor,
          [plotWidth / 2, plotHeight / 2],
          zoomMin,
          max
        )
      );
    },
    [flyTo, plotWidth, plotHeight, zoomMin, zoomMax, focusMaxZoom, focusedKey]
  );

  // Active region or marker.
  const [active, setActive] = React.useState<ChoroplethActive | null>(null);
  const [pointer, setPointer] = React.useState<[number, number] | null>(null);

  // Wheel zoom and drag to pan.
  const drag = React.useRef<{
    x: number;
    y: number;
    camera: ChoroplethCameraTransform;
    moved: boolean;
  } | null>(null);
  const dragged = React.useRef(false);
  const consumeDrag = React.useCallback(() => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  }, []);
  React.useEffect(() => {
    const node = svgRef.current;
    if (!(node && zoomEnabled) || status !== "ready") {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      const at: [number, number] = [
        event.clientX - rect.left - margin.left,
        event.clientY - rect.top - margin.top,
      ];
      flight.current?.stop();
      setCamera((current) =>
        zoomCameraAround(
          current,
          Math.exp(-event.deltaY * WHEEL_SENSITIVITY),
          at,
          zoomMin,
          zoomMax
        )
      );
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [zoomEnabled, status, zoomMin, zoomMax, margin.left, margin.top]);

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!zoomEnabled || event.button !== 0) {
      return;
    }
    drag.current = {
      camera: cameraRef.current,
      moved: false,
      x: event.clientX,
      y: event.clientY,
    };
  };
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (d) {
      const dx = event.clientX - d.x;
      const dy = event.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        d.moved = true;
        flight.current?.stop();
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      if (d.moved) {
        setCamera({ ...d.camera, x: d.camera.x + dx, y: d.camera.y + dy });
      }
    }
    if (perspective?.overview?.view === "pointer") {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width > 0) {
        setPointerFraction((event.clientX - rect.left) / rect.width);
      }
    }
  };
  const endDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current?.moved) {
      dragged.current = true;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    drag.current = null;
  };

  // Perspective.
  const [pointerFraction, setPointerFraction] = React.useState(0.5);
  const angles = React.useMemo(() => {
    if (!perspective) {
      return { rotateX: 0, rotateY: 0 };
    }
    const overview = perspective.overview ?? {};
    const yaw = overview.yaw ?? 18;
    const tilt = overview.tilt ?? 0;
    if (focusedKey !== null) {
      const focus = perspective.focus ?? {};
      const focusYaw = focus.yaw ?? yaw;
      const focusTilt = focus.tilt ?? tilt;
      let view: "flat" | "west" | "east" | "auto" | "pointer" =
        focus.view ?? overview.view ?? "flat";
      if (view === "pointer") {
        view = "auto";
      }
      if (view === "auto") {
        const entry = features.find((f) => f.key === focusedKey);
        view = entry && entry.centroid[0] > plotWidth / 2 ? "east" : "west";
      }
      return {
        rotateX: focusTilt,
        rotateY: sideYaw(view, focusYaw),
      };
    }
    const view = overview.view ?? "flat";
    if (view === "pointer") {
      return {
        rotateX: tilt,
        rotateY: motionValues.reduced
          ? 0
          : yaw * (1 - 2 * Math.min(1, Math.max(0, pointerFraction))),
      };
    }
    return {
      rotateX: tilt,
      rotateY: sideYaw(view, yaw),
    };
  }, [
    perspective,
    focusedKey,
    features,
    plotWidth,
    pointerFraction,
    motionValues.reduced,
  ]);
  const pointerSwing =
    perspective?.overview?.view === "pointer" && focusedKey === null;
  const angleTransition = pointerSwing
    ? {
        duration: motionValues.tooltip.duration,
        ease: motionValues.tooltip.ease,
      }
    : cameraTransition;
  const edgeFade = Math.min(50, Math.max(0, perspective?.edgeFade ?? 0));
  const edgeMask =
    edgeFade > 0
      ? `linear-gradient(to right, transparent, currentColor ${edgeFade}%, currentColor ${100 - edgeFade}%, transparent), linear-gradient(to bottom, transparent, currentColor ${edgeFade}%, currentColor ${100 - edgeFade}%, transparent)`
      : undefined;

  const revealProgress = useRevealProgress(
    motionValues.reveal,
    status === "ready"
  );

  const toScreen = React.useCallback(
    (point: [number, number]): [number, number] => [
      camera.x + camera.k * point[0],
      camera.y + camera.k * point[1],
    ],
    [camera]
  );

  const context: ChoroplethContextValue = {
    active,
    camera,
    cameraTransition,
    chartId,
    clickToZoom,
    consumeDrag,
    features,
    focusedKey,
    focusFeature,
    focusMaxZoom,
    focusPoint,
    format,
    height: plotHeight,
    margin,
    motion: motionValues,
    path,
    pointer,
    projection,
    reset,
    revealProgress,
    setActive,
    setPointer,
    toScreen,
    valueExtent,
    width: plotWidth,
    zoomBy,
  };

  const zoomed = focusedKey !== null || !sameCamera(camera, initialCamera);
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (key === "Escape") {
      event.preventDefault();
      if (zoomed) {
        reset();
      } else {
        setActive(null);
      }
      return;
    }
    if (key === "Enter" || key === " ") {
      if (clickToZoom && active?.kind === "feature") {
        event.preventDefault();
        if (focusedKey === features[active.index]?.key) {
          reset();
        } else {
          focusFeature(active.index);
        }
      }
      return;
    }
    if (
      (zoomEnabled || clickToZoom) &&
      (key === "+" || key === "=" || key === "-" || key === "_")
    ) {
      event.preventDefault();
      zoomBy(
        key === "+" || key === "=" ? KEY_ZOOM_FACTOR : 1 / KEY_ZOOM_FACTOR
      );
      return;
    }
    const mapped = VERTICAL_TO_HORIZONTAL[key] ?? key;
    const position =
      active?.kind === "feature" ? order.indexOf(active.index) : -1;
    const next = nextIndexForKey(
      mapped,
      position === -1 ? null : position,
      order.length
    );
    if (next === undefined || next === null) {
      return;
    }
    event.preventDefault();
    setPointer(null);
    setActive({ index: order[next], kind: "feature", source: "keyboard" });
  };

  const announcement = React.useMemo(() => {
    if (!active) {
      return "";
    }
    if (active.kind === "marker") {
      return active.label;
    }
    const entry = features[active.index];
    if (!entry) {
      return "";
    }
    return messages.activePoint(
      entry.name,
      entry.value === null ? messages.noData : format.value(entry.value)
    );
  }, [active, features, messages, format]);

  const elements = flattenChartChildren(children);
  const background = elements.filter(
    (el) => choroplethLayerOf(el) === "background"
  );
  const cameraLayer = elements.filter(
    (el) => choroplethLayerOf(el) === "camera"
  );
  const screenLayer = elements.filter(
    (el) => choroplethLayerOf(el) === "screen"
  );
  const htmlLayer = elements.filter((el) => choroplethLayerOf(el) === "html");

  const sizeStyle: React.CSSProperties =
    height === undefined ? { aspectRatio } : { height };
  const label = props["aria-label"] ?? messages.map;
  const ready = status === "ready";

  return (
    <ChoroplethProvider value={context}>
      <div
        {...props}
        data-slot="chart"
        data-chart="choropleth"
        data-status={status}
        className={cn("relative flex w-full flex-col gap-3", className)}
        style={{ ...style }}
      >
        <ChartSummary id={summaryId}>{summary}</ChartSummary>
        <div
          ref={containerRef}
          className="relative w-full"
          style={{ ...sizeStyle }}
        >
          {ready ? (
            <div
              role={interactive ? "group" : "img"}
              aria-label={label}
              aria-describedby={
                [summary ? summaryId : null, interactive ? hintId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-roledescription={interactive ? messages.map : undefined}
              tabIndex={interactive && features.length ? 0 : undefined}
              onKeyDown={interactive ? onKeyDown : undefined}
              onBlur={
                interactive
                  ? (event) => {
                      if (
                        !event.currentTarget.contains(
                          event.relatedTarget as Node | null
                        )
                      ) {
                        setActive(null);
                      }
                    }
                  : undefined
              }
              className={cn(
                "absolute inset-0 overflow-hidden rounded-md",
                interactive && CHART_FOCUS_RING
              )}
            >
              {background}
              <div
                className="absolute inset-0"
                style={{
                  ...(perspective
                    ? { perspective: perspective.depth ?? DEFAULT_DEPTH }
                    : undefined),
                }}
              >
                <motion.div
                  className="absolute inset-0"
                  initial={false}
                  animate={angles}
                  transition={angleTransition}
                  style={{
                    ...(edgeMask
                      ? {
                          maskComposite: "intersect",
                          maskImage: edgeMask,
                          WebkitMaskComposite: "source-in",
                          WebkitMaskImage: edgeMask,
                        }
                      : undefined),
                  }}
                >
                  <svg
                    ref={svgRef}
                    width={width}
                    height={measuredHeight}
                    className={cn("block", zoomEnabled && "touch-none")}
                    aria-hidden="true"
                    onPointerDown={interactive ? onPointerDown : undefined}
                    onPointerMove={interactive ? onPointerMove : undefined}
                    onPointerUp={interactive ? endDrag : undefined}
                    onPointerCancel={interactive ? endDrag : undefined}
                    onPointerLeave={
                      interactive
                        ? () => {
                            if (perspective?.overview?.view === "pointer") {
                              setPointerFraction(0.5);
                            }
                          }
                        : undefined
                    }
                  >
                    <g transform={`translate(${margin.left},${margin.top})`}>
                      {interactive ? (
                        <rect
                          data-slot="choropleth-backdrop"
                          width={plotWidth}
                          height={plotHeight}
                          fill="transparent"
                          onClick={() => {
                            if (consumeDrag()) {
                              return;
                            }
                            if (clickToZoom && focusedKey !== null) {
                              reset();
                            }
                          }}
                        />
                      ) : null}
                      <g
                        data-slot="choropleth-camera"
                        data-zoom={camera.k.toFixed(3)}
                        transform={`translate(${camera.x},${camera.y}) scale(${camera.k})`}
                        opacity={revealProgress}
                      >
                        {cameraLayer}
                      </g>
                      {screenLayer}
                    </g>
                  </svg>
                </motion.div>
              </div>
              <div
                data-slot="chart-overlay"
                className="pointer-events-none absolute inset-0"
              >
                {htmlLayer}
              </div>
              {interactive ? (
                <>
                  <p id={hintId} className="sr-only">
                    {messages.mapKeyboardHint}
                  </p>
                  <ChartLiveRegion>{announcement}</ChartLiveRegion>
                </>
              ) : null}
            </div>
          ) : (
            <ChartState
              status={status}
              onRetry={onRetry}
              shape="block"
              aria-label={status === "loading" ? loadingLabel : undefined}
            />
          )}
        </div>
      </div>
    </ChoroplethProvider>
  );
}

export {
  ChoroplethBackground,
  type ChoroplethBackgroundProps,
} from "./choropleth-background";
export type {
  ChoroplethActive,
  ChoroplethFeatureEntry,
} from "./choropleth-context";
export { useChoropleth, useChoroplethCamera } from "./choropleth-context";
export {
  ChoroplethDotGrid,
  type ChoroplethDotGridProps,
} from "./choropleth-dot-grid";
export {
  ChoroplethFeature,
  type ChoroplethFeatureProps,
} from "./choropleth-feature";
export type {
  ChoroplethCameraTransform,
  ChoroplethColor,
  ChoroplethFeatureCollection,
  ChoroplethFeatureData,
  ChoroplethProperties,
  ChoroplethTransformMatrix,
} from "./choropleth-geometry";
export {
  ChoroplethGraticule,
  type ChoroplethGraticuleProps,
} from "./choropleth-graticule";
export {
  ChoroplethMarker,
  type ChoroplethMarkerProps,
} from "./choropleth-marker";
export {
  ChoroplethTooltip,
  type ChoroplethTooltipProps,
} from "./choropleth-tooltip";

export default ChoroplethChart;
