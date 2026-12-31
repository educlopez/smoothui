"use client";

import { ReadingRow } from "@docs/components/preview/reading-row";
import { BlurMagic } from "@docs/components/blurmagic/blurmagic";
import {
  DemoSyncProvider,
  sameHeading,
} from "@docs/components/docs-reading/demo-sync";
import { PreviewCode } from "@docs/components/preview/code";
import {
  FileTypeIcon,
  languageOf,
  tabLabel,
} from "@docs/components/preview/code-explorer";
import { SceneTabs } from "@docs/components/preview/scene-tabs";
import {
  DEMO_SCENE_MESSAGE,
  DEMO_SCENES_REQUEST,
  isDemoScenesReadyMessage,
} from "@docs/lib/demo-scenes";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@repo/shadcn-ui/components/ui/toggle-group";
import { cn } from "@repo/shadcn-ui/lib/utils";
import {
  Code2,
  FileText,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  SquareArrowOutUpRight,
  Tablet,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface PreviewFile {
  code: string;
  path: string;
}

type Viewport = "desktop" | "tablet" | "mobile";
type Pane = "info" | "source";

/**
 * Real device widths rather than round numbers: 390 is an iPhone 15/16 and 768 is
 * the iPad portrait width every responsive bug shows up at.
 */
const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: "100%",
  mobile: "390px",
  tablet: "768px",
};

const VIEWPORTS: { icon: ReactNode; label: string; value: Viewport }[] = [
  {
    icon: <Monitor aria-hidden="true" size={15} />,
    label: "Desktop width",
    value: "desktop",
  },
  {
    icon: <Tablet aria-hidden="true" size={15} />,
    label: "Tablet width",
    value: "tablet",
  },
  {
    icon: <Smartphone aria-hidden="true" size={15} />,
    label: "Mobile width",
    value: "mobile",
  },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const PANE_DURATION = 0.22;
/** Distance the incoming pane travels. Small enough to read as a lift, not a slide. */
const PANE_OFFSET = 14;
const PREVIEW_TOOL =
  "float-trigger preview-tool focus-ring state-transition flex cursor-pointer items-center justify-center text-popover-foreground outline-none hover:bg-accent";

export interface SplitPreviewShellProps {
  /** The info column: title, description, install command, MDX body. */
  children: ReactNode;
  /** Every file behind the demo, in tab order: the example first, then its deps. */
  files: PreviewFile[];
  /**
   * Site chrome that belongs under the reading column (prev/next, footer).
   * Rendered *after* the bottom fade so the sticky veil does not wash over it.
   */
  footer?: ReactNode;
  /** The section catalogue trigger + drawer. */
  nav?: ReactNode;
  /**
   * Isolated route for this demo. It is both the pop-out target and the iframe
   * the stage renders, so the viewport switcher changes a real viewport.
   */
  popOutHref: string;
  /** Name shown above the code pane. */
  title: string;
}

/**
 * Component and block pages: the documentation scrolls, the component does not.
 *
 * Two decisions worth knowing about:
 *
 * 1. The split lives *inside* the docs content track — a flex row with a `sticky`
 *    right column — rather than a fixed 100vh app shell. The page keeps scrolling
 *    like a page, so Fumadocs' heading tracking, our full-width footer and the
 *    browser's scroll restoration all keep working.
 * 2. The stage renders the demo in an **iframe** pointed at its isolated route.
 *    Constraining a `div` to 390px only narrows the box — the demo inside still
 *    lays itself out for the wide viewport it thinks it is in, so media queries
 *    never fire and wide content spills. An iframe *is* a viewport, so the
 *    switcher shows what a phone would actually show.
 */
export const SplitPreviewShell = ({
  children,
  files,
  footer,
  nav,
  popOutHref,
  title,
}: SplitPreviewShellProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [isInfoHidden, setIsInfoHidden] = useState(false);
  const [pane, setPane] = useState<Pane>("info");
  // The server cannot know the visitor's motion preference. Only animate
  // an explicit tab change, never the first render of the documentation.
  const [hasSwitched, setHasSwitched] = useState(false);
  const selectPane = (next: Pane) => {
    setHasSwitched(true);
    setPane(next);
  };
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [activeFile, setActiveFile] = useState(0);
  const [scenes, setScenes] = useState<string[]>([]);
  const [activeScene, setActiveScene] = useState<string | null>(null);
  /** Bottom veil clears once the footer enters the viewport. */
  const [veilClear, setVeilClear] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const scenesRef = useRef<string[]>([]);
  const pendingHeadingRef = useRef<string | null>(null);
  const file = files[activeFile] ?? files[0];

  useEffect(() => {
    const node = footerRef.current;
    if (!node) {
      return;
    }
    // Expand the root downward so the veil clears as the footer approaches,
    // not only once the copyright bar is already under the fade.
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVeilClear(entry?.isIntersecting ?? false);
      },
      { rootMargin: "0px 0px 35% 0px", threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const applyScene = useCallback((heading: string) => {
    const match = scenesRef.current.find((name) => sameHeading(name, heading));
    if (!match) {
      return;
    }
    setActiveScene(match);
    iframeRef.current?.contentWindow?.postMessage(
      { scene: match, type: DEMO_SCENE_MESSAGE },
      window.location.origin,
    );
  }, []);

  const showSection = useCallback(
    (heading: string) => {
      pendingHeadingRef.current = heading;
      applyScene(heading);
    },
    [applyScene],
  );

  const sync = useMemo(() => ({ showSection }), [showSection]);

  const requestScenes = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: DEMO_SCENES_REQUEST },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow
      ) {
        return;
      }
      if (!isDemoScenesReadyMessage(event.data)) {
        return;
      }
      scenesRef.current = event.data.scenes;
      setScenes(event.data.scenes);
      if (pendingHeadingRef.current) {
        applyScene(pendingHeadingRef.current);
      }
    };

    window.addEventListener("message", onMessage);
    // The iframe can load and announce before the parent hydrates.
    requestScenes();
    return () => window.removeEventListener("message", onMessage);
  }, [applyScene, requestScenes]);

  const paneTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: PANE_DURATION, ease: EASE_OUT };

  return (
    // Preview first in the DOM, reversed on desktop: on a phone the component is
    // what you came for, so it goes above the prose; on a wide screen it belongs
    // on the right.
    // The row stays inside Fumadocs' prose scope so the info column keeps every
    // heading, list and table style it has today; only the stage opts out.
    <div className="flex flex-col-reverse gap-6 lg:flex-row lg:gap-10">
      <div
        className={cn(
          "min-w-0 flex-1",
          isInfoHidden && "hidden lg:hidden",
          // Cancels the page's 56px top padding, same as the stage does, so the
          // row starts where it will end up once pinned instead of travelling
          // down to the navbar on the first scroll.
          "lg:-mt-14",
          "split-reading reading-gutters",
          pane === "info" && "split-reading-info",
        )}
      >
        {/* The crumb and the pane switch follow the scroll: on a page this long
            you should never have to scroll back up to change what you are
            reading, or to find your way out. */}
        <ReadingRow
          className={
            pane === "info"
              ? "mb-6"
              : "mb-3 bg-background shadow-[0_-3.5rem_0_var(--color-background)]"
          }
          contentClassName="justify-start gap-3 lg:justify-between"
          pinned={pane !== "info"}
          veil={
            pane === "info" ? (
              <BlurMagic
                background="var(--reading-surface)"
                blur="6px"
                className="reading-veil reading-veil-top"
                side="top"
                stop="84%"
                style={{
                  background:
                    "linear-gradient(to bottom, var(--reading-surface) 84%, transparent)",
                }}
              />
            ) : null
          }
        >
          <div className="hidden lg:block">{nav}</div>
          <fieldset className="docs-mode-switch">
            <legend className="sr-only">Component detail view</legend>
            <PaneTab
              icon={<FileText aria-hidden="true" size={14} />}
              isActive={pane === "info"}
              label="Documentation"
              onClick={() => selectPane("info")}
            />
            <PaneTab
              icon={<Code2 aria-hidden="true" size={14} />}
              isActive={pane === "source"}
              label="Code"
              onClick={() => selectPane("source")}
            />
          </fieldset>
        </ReadingRow>

        {/* Keyed on the pane, no `AnimatePresence`: waiting for an exit
            animation means the incoming pane never mounts if the frame loop is
            throttled — a background tab froze the switch entirely. Remounting and
            animating in has no such dependency. */}
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="min-w-0"
          initial={
            hasSwitched && !shouldReduceMotion
              ? { opacity: 0, y: PANE_OFFSET }
              : false
          }
          key={pane}
          transition={paneTransition}
        >
          {pane === "info" ? (
            <DemoSyncProvider value={sync}>
              <div className="split-reading-content pb-4">{children}</div>
            </DemoSyncProvider>
          ) : (
            <div className="docs-panel docs-source-panel not-prose flex min-w-0 flex-col lg:sticky lg:top-[9.75rem] lg:h-[calc(100dvh-11rem)]">
              {/* Tabs, not the blocks pages' file tree: the reading column is
                  under half the viewport, and a 16rem sidebar next to the source
                  would leave the code itself too narrow to read. A component's
                  file list is short enough that a strip of names does the job. */}
              <div className="docs-tab-rail flex min-w-0 items-center gap-1 overflow-x-auto rounded-t-[inherit] border-border border-b bg-muted/40">
                {files.map((entry, index) => (
                  <button
                    aria-pressed={index === activeFile}
                    className={cn(
                      "docs-inset-control focus-ring state-transition flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs outline-none focus-visible:ring-inset",
                      index === activeFile
                        ? "bg-background text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    key={entry.path}
                    onClick={() => setActiveFile(index)}
                    type="button"
                  >
                    <FileTypeIcon path={entry.path} />
                    {tabLabel(entry.path)}
                  </button>
                ))}
              </div>
              {/* Fumadocs' code block caps its scroller at 600px, so inside a
                  full-height panel the code stopped halfway and left the rest of
                  the box empty. Let it fill and scroll on its own. */}
              <div className="code-explorer-lines min-h-0 w-full min-w-0 flex-1 overflow-auto rounded-b-[inherit] bg-background [&>div]:h-full [&_.fd-scroll-container]:h-full [&_.fd-scroll-container]:max-h-none! [&_figure]:h-full [&_figure]:bg-background! [&_pre]:min-h-full">
                {file ? (
                  <PreviewCode
                    code={file.code}
                    filename={file.path}
                    language={languageOf(file.path)}
                  />
                ) : null}
              </div>
            </div>
          )}
        </motion.div>

        {/* Reading pane only, like the top one: the code panel has its own
            scroll and nothing passes underneath, so a blur there would just
            smudge the last lines. */}
        {/* Sticky rather than fixed: it rides the bottom of the viewport but only
            ever covers the reading column. Clears when the footer enters view so
            the copyright bar is not washed out by the veil. */}
        {pane === "info" && (
          <div
            aria-hidden
            className={cn(
              "not-prose pointer-events-none sticky bottom-0 z-20 hidden h-10 transition-opacity duration-200 lg:block",
              veilClear ? "opacity-0" : "opacity-100",
            )}
          >
            <BlurMagic
              background="var(--reading-surface)"
              blur="6px"
              className="reading-veil reading-veil-bottom"
              side="bottom"
              stop="25%"
              style={{
                background:
                  "linear-gradient(to top, var(--reading-surface), transparent)",
              }}
            />
          </div>
        )}

        {footer ? (
          <div className="not-prose relative z-30 pb-24" ref={footerRef}>
            {footer}
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "not-prose relative w-full",
          // As tall as the viewport and pinned to its top: the menu floats over
          // the stage, so the stage never scrolls out from under the component.
          "lg:sticky lg:top-0 lg:h-dvh lg:self-start",
          // Cancels the docs page's own padding (56px top, 32px sides at md+) and
          // the 56px header row, so the stage bleeds off the top and right edges
          // instead of floating inside the article's gutter.
          "lg:-mt-28 lg:-mr-8",
          // The reading column stays pinned to the end because it contains the
          // footer, so its container runs to the bottom of the page. The stage
          // has no such tail: it was releasing 32px early, exactly the article's
          // bottom padding. Reclaiming it makes both sides behave the same.
          "lg:-mb-8",
          isInfoHidden ? "lg:w-full" : "lg:w-[46%] xl:w-[50%]",
        )}
      >
        {/* The same dotted stage every preview in the docs uses (`frame-box`), so
            this looks like SmoothUI and not like a second design. On a phone the
            column sits mid-article, where a radius keeps it from bleeding into the
            prose; on desktop it runs edge to edge. */}
        <div className="preview-measure-stage frame-box relative mb-20 flex h-[calc(100dvh-11rem)] max-h-[36rem] items-center justify-center overflow-hidden rounded-xl lg:mb-0 lg:h-full lg:max-h-none lg:rounded-none lg:pt-14">
          {/* Sized with `max-width`, not `width`: as a flex item the stage's used
              width comes from the layout, so an inline `width` was ignored while a
              `max-width` constrains it — which is what makes the switcher real.
              No card, no border, no white fill: a narrowed viewport is just a
              narrower window onto the same dotted stage. The iframe is loaded with
              `?embed=1` so its document is transparent and the dots show through. */}
          {/* No transition on `max-width`: the desktop value is a percentage and
              the device values are px, and a percentage↔px transition does not
              interpolate — the property got stuck at 100% and the switcher looked
              dead. A viewport change is a discrete change anyway. */}
          <div
            className="relative z-1 h-full w-full min-w-0"
            style={{ maxWidth: VIEWPORT_WIDTH[viewport] }}
          >
            <iframe
              className="size-full border-0 bg-transparent"
              onLoad={requestScenes}
              ref={iframeRef}
              src={`${popOutHref}?embed=1`}
              title={`${title} preview`}
            />
            {viewport === "desktop" ? null : (
              <div
                aria-hidden="true"
                className="preview-measure-guides pointer-events-none absolute inset-0 z-2"
                data-preview-guides={viewport}
              >
                <div className="preview-measure-ruler">
                  <span className="rounded-sm bg-card px-1.5 py-0.5 text-muted-foreground text-xs tabular-nums leading-none">
                    {VIEWPORT_WIDTH[viewport].replace("px", " px")}
                  </span>
                </div>
              </div>
            )}
          </div>

          <SceneTabs
            activeScene={activeScene}
            onSelect={(scene) => {
              pendingHeadingRef.current = scene;
              applyScene(scene);
            }}
            scenes={scenes}
          />

          {/* Desktop only: on a phone the stage is the width of the screen, so a
              viewport switcher is meaningless and the rest is chrome over the one
              thing you came to see. */}
          <div className="docs-stage-tools overlay-surface portfolio-float-surface absolute top-17 right-3 z-10 hidden items-center gap-1 rounded-lg border border-border bg-popover p-[var(--portfolio-float-padding)] text-popover-foreground lg:flex">
            <ToggleGroup
              aria-label="Preview viewport"
              className="flex gap-1"
              onValueChange={(value) => {
                if (value) {
                  setViewport(value as Viewport);
                }
              }}
              role="radiogroup"
              type="single"
              value={viewport}
            >
              {VIEWPORTS.map(({ icon, label, value }) => (
                <ToggleGroupItem
                  className={cn(
                    PREVIEW_TOOL,
                    "data-[state=on]:bg-[var(--portfolio-float-selected)] data-[state=on]:text-popover-foreground",
                  )}
                  key={value}
                  title={label}
                  value={value}
                >
                  <span className="sr-only">{label}</span>
                  {icon}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Link
              className={PREVIEW_TOOL}
              href={popOutHref}
              rel="noopener noreferrer"
              target="_blank"
              title="Open preview in a new tab"
            >
              <span className="sr-only">Open preview in a new tab</span>
              <SquareArrowOutUpRight aria-hidden="true" size={15} />
            </Link>
            <button
              aria-pressed={isInfoHidden}
              className={PREVIEW_TOOL}
              onClick={() => setIsInfoHidden((hidden) => !hidden)}
              title={isInfoHidden ? "Show the docs" : "Preview full width"}
              type="button"
            >
              <span className="sr-only">
                {isInfoHidden ? "Show the docs" : "Preview full width"}
              </span>
              {isInfoHidden ? (
                <Minimize2 aria-hidden="true" size={15} />
              ) : (
                <Maximize2 aria-hidden="true" size={15} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const PaneTab = ({
  icon,
  isActive,
  label,
  onClick,
}: {
  icon: ReactNode;
  isActive: boolean;
  label: string;
  onClick: () => void;
}) => (
  <button
    aria-pressed={isActive}
    className={cn(
      "docs-inset-control focus-ring state-transition flex min-h-7 pointer-coarse:min-h-10 cursor-pointer items-center gap-1.5 px-2 font-medium text-xs outline-none",
      isActive
        ? "text-foreground"
        : "text-muted-foreground hover:text-foreground",
    )}
    onClick={onClick}
    type="button"
  >
    {icon}
    {label}
  </button>
);
