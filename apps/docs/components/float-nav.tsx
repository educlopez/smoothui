"use client";

import { useOutsidePress } from "@docs/hooks/use-outside-press";
import { cn } from "@repo/shadcn-ui/lib/utils";
import {
  IslandSurface,
  type Palette,
  type Press,
} from "@repo/smoothui/components/dynamic-island";
import { DURATION_INSTANT, EASE_OUT } from "@repo/smoothui/lib/animation";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useColorPickerFloatNav } from "./color-picker-float-nav";
import { useKitFloatNav } from "./kit-float-nav";
import { usePmFloatNav } from "./pm-float-nav";
import { useSoundFloatNav } from "./sound-float-nav";

const PALETTE: Palette = ["#ff4fa3", "#f6a2d1", "#d12a88"];
const PANEL_LABELS = {
  bundle: "Install bundle",
  package: "Package manager",
  sound: "Sound settings",
  theme: "Theme settings",
};
type Panel = keyof typeof PANEL_LABELS;

export interface FloatPanelTrigger {
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
  open: boolean;
  panelId: string;
}

function FloatingPanel({
  children,
  label,
  id,
}: {
  children: ReactNode;
  label: string;
  id: string;
}) {
  const present = useIsPresent();
  const reduce = useReducedMotion();

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      aria-hidden={!present}
      aria-label={label}
      className="overlay-surface portfolio-float-surface absolute bottom-full left-1/2 mb-1.5 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-border bg-popover p-[var(--portfolio-float-padding)] text-popover-foreground outline-none"
      data-floating-panel=""
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
      id={id}
      inert={!present}
      initial={reduce ? false : { opacity: 0, y: 4 }}
      tabIndex={-1}
      transition={reduce ? DURATION_INSTANT : { duration: 0.2, ease: EASE_OUT }}
    >
      <div className="max-h-[min(65dvh,36rem)] overflow-y-auto overscroll-contain rounded-[4px]">
        {children}
      </div>
    </motion.section>
  );
}

export function FloatNav({ hidden = false }: { hidden?: boolean }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [press, setPress] = useState<Press | null>(null);
  const panelId = useId();
  const nav = useRef<HTMLElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pressId = useRef(0);

  const playPress = (event: MouseEvent<HTMLButtonElement>) => {
    const box = shell.current?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const button = event.currentTarget.getBoundingClientRect();
    pressId.current += 1;
    setPress({
      bottom: true,
      id: pressId.current,
      x: (event.detail ? event.clientX : button.x + button.width / 2) - box.x,
      y:
        box.bottom -
        (event.detail ? event.clientY : button.y + button.height / 2),
    });
  };

  const triggerProps = (key: Panel): FloatPanelTrigger => ({
    onToggle: (event) => {
      playPress(event);
      trigger.current = event.currentTarget;
      setPanel(panel === key ? null : key);
    },
    open: panel === key,
    panelId: `${panelId}-${key}`,
  });

  const dismiss = () => {
    setPanel(null);
    trigger.current?.focus();
  };

  const theme = useColorPickerFloatNav(triggerProps("theme"));
  const kit = useKitFloatNav(triggerProps("bundle"));
  const sound = useSoundFloatNav(triggerProps("sound"));
  const pm = usePmFloatNav({ ...triggerProps("package"), onSelect: dismiss });
  const panels = {
    bundle: kit.content,
    package: pm.content,
    sound: sound.content,
    theme: theme.content,
  };

  const closeOnOutsidePress = useCallback(() => setPanel(null), []);
  useOutsidePress({
    active: Boolean(panel),
    boundary: nav,
    includeChildFrames: true,
    onOutsidePress: closeOnOutsidePress,
  });

  useEffect(() => {
    if (!panel) {
      return;
    }
    document
      .getElementById(`${panelId}-${panel}`)
      ?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        nav.current?.contains(document.activeElement)
      ) {
        event.preventDefault();
        setPanel(null);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [panel, panelId]);

  useEffect(() => {
    if (hidden) {
      setPanel(null);
    }
  }, [hidden]);

  return (
    <nav
      aria-label="Floating Navigation"
      className={cn(
        "fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2",
        hidden && "hidden"
      )}
      hidden={hidden}
      ref={nav}
    >
      <IslandSurface
        className="portfolio-float-surface rounded-lg [&>div:first-child]:p-[var(--portfolio-float-padding)]"
        contentKey="controls"
        data-floating-island=""
        footer={
          <div className="mx-auto flex w-max max-w-full items-center justify-center gap-1.5 whitespace-nowrap">
            {sound.trigger}
            {theme.trigger}
            <span aria-hidden="true" className="h-5 w-px bg-border" />
            {pm.trigger}
            {kit.trigger}
          </div>
        }
        glow={{ palette: PALETTE, press }}
        ref={shell}
      />
      <AnimatePresence initial={false}>
        {panel && panels[panel] ? (
          <FloatingPanel
            id={`${panelId}-${panel}`}
            key={panel}
            label={PANEL_LABELS[panel]}
          >
            {panels[panel]}
          </FloatingPanel>
        ) : null}
      </AnimatePresence>
    </nav>
  );
}
