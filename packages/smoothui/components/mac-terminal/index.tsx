"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const DEFAULT_PROMPT = "~ %";
const DEFAULT_TITLE = "Terminal";
const DEFAULT_TYPING_SPEED = 24;
const DEFAULT_MAX_HEIGHT = 360;
const TICK_MS = 40;
const LOOP_PAUSE_MS = 1500;
const OUTPUT_DEFAULT_DELAY_MS = 200;
const INTERSECTION_THRESHOLD = 0.35;
const TRAFFIC_LIGHT_CLASS = "size-3 rounded-full";
const LIGHT_BUTTON =
  "focus-ring state-transition relative rounded-full outline-none after:absolute after:top-1/2 after:left-1/2 after:size-6 after:-translate-1/2 pointer-coarse:after:size-(--sui-control)";

export type TerminalLineType =
  | "command"
  | "output"
  | "error"
  | "success"
  | "comment";

export interface TerminalLine {
  delay?: number;
  id: string;
  text: string;
  type: TerminalLineType;
}

export type MacTerminalTheme = "dark" | "light" | "auto";

export interface MacTerminalProps {
  autoPlay?: boolean;
  className?: string;
  lines: TerminalLine[];
  loop?: boolean;
  maxHeight?: number | string;
  onClose?: () => void;
  onComplete?: () => void;
  onMinimize?: () => void;
  prompt?: string;
  showTrafficLights?: boolean;
  theme?: MacTerminalTheme;
  title?: string;
  typingSpeed?: number;
}

type MachinePhase = "delay" | "typing";

interface Machine {
  finished: boolean;
  lineIndex: number;
  phase: MachinePhase;
  phaseElapsed: number;
}

interface TypingDraft {
  chars: number;
  line: TerminalLine;
}

interface ThemeStyle {
  body: string;
  border: string;
  caret: string;
  chrome: string;
  command: string;
  comment: string;
  error: string;
  output: string;
  prompt: string;
  success: string;
  title: string;
}

// A terminal can keep its own theme when the surrounding page changes.
// The smooth ramp reverses in dark mode, so pair the corresponding stops.
const THEME_STYLES: Record<"dark" | "light", ThemeStyle> = {
  dark: {
    body: "bg-smooth-1000 text-smooth-100 dark:bg-smooth-50 dark:text-smooth-1000",
    border: "border-smooth-950 dark:border-smooth-300",
    caret: "bg-success",
    chrome: "bg-smooth-1000 dark:bg-smooth-100",
    command: "text-smooth-50 dark:text-smooth-1000",
    comment: "text-smooth-600 dark:text-smooth-900",
    error:
      "text-[color-mix(in_oklab,var(--color-destructive),var(--color-smooth-50)_25%)] dark:text-destructive-ink",
    output: "text-smooth-400 dark:text-smooth-950",
    prompt: "text-success",
    success: "text-success",
    title: "text-smooth-600 dark:text-smooth-900",
  },
  light: {
    body: "bg-smooth-50 text-smooth-950 dark:bg-smooth-1000 dark:text-smooth-200",
    border: "border-smooth-400 dark:border-smooth-950",
    caret: "bg-info",
    chrome: "bg-smooth-200 dark:bg-smooth-1000",
    command: "text-smooth-1000 dark:text-smooth-50",
    comment: "text-smooth-900 dark:text-smooth-600",
    error:
      "text-destructive-ink dark:text-[color-mix(in_oklab,var(--color-destructive),var(--color-smooth-50)_40%)]",
    output: "text-smooth-900 dark:text-smooth-500",
    prompt:
      "text-blue-ink dark:text-[color-mix(in_oklab,var(--color-blue-ink),var(--color-smooth-50)_40%)]",
    success:
      "text-green-ink dark:text-[color-mix(in_oklab,var(--color-success),var(--color-smooth-50)_40%)]",
    title: "text-smooth-900 dark:text-smooth-600",
  },
};

const createMachine = (): Machine => ({
  finished: false,
  lineIndex: 0,
  phase: "delay",
  phaseElapsed: 0,
});

const getLineToneClass = (
  type: TerminalLineType,
  styles: ThemeStyle,
): string => {
  switch (type) {
    case "error":
      return styles.error;
    case "success":
      return styles.success;
    case "comment":
      return styles.comment;
    case "command":
      return styles.command;
    default:
      return styles.output;
  }
};

export default function MacTerminal({
  autoPlay = true,
  className,
  lines,
  loop = false,
  maxHeight = DEFAULT_MAX_HEIGHT,
  onClose,
  onComplete,
  onMinimize,
  prompt = DEFAULT_PROMPT,
  showTrafficLights = true,
  theme = "dark",
  title = DEFAULT_TITLE,
  typingSpeed = DEFAULT_TYPING_SPEED,
}: MacTerminalProps) {
  const motionPreference = useReducedMotion();
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);
  useEffect(() => {
    setShouldReduceMotion(Boolean(motionPreference));
  }, [motionPreference]);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<Machine>(createMachine());
  const shouldPlayRef = useRef(false);
  const linesRef = useRef(lines);
  const loopRef = useRef(loop);
  const onCompleteRef = useRef(onComplete);
  const typingSpeedRef = useRef(
    typingSpeed > 0 ? typingSpeed : DEFAULT_TYPING_SPEED,
  );
  const calledOnCompleteRef = useRef(false);

  linesRef.current = lines;
  loopRef.current = loop;
  onCompleteRef.current = onComplete;
  typingSpeedRef.current = typingSpeed > 0 ? typingSpeed : DEFAULT_TYPING_SPEED;

  const [completedLines, setCompletedLines] = useState<TerminalLine[]>([]);
  const [typingDraft, setTypingDraft] = useState<TypingDraft | null>(null);
  const [hasStarted, setHasStarted] = useState(autoPlay);
  const [isInView, setIsInView] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [systemPrefersDark, setSystemPrefersDark] = useState(true);

  const isInteractive = !(autoPlay || hasStarted || shouldReduceMotion);
  const autoTheme: "dark" | "light" = systemPrefersDark ? "dark" : "light";
  const resolvedTheme: "dark" | "light" = theme === "auto" ? autoTheme : theme;
  const styles = THEME_STYLES[resolvedTheme];
  const resolvedMaxHeight =
    typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;
  const hasLightHandlers = Boolean(onClose || onMinimize);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry?.isIntersecting ?? false);
      },
      { threshold: INTERSECTION_THRESHOLD },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === "visible");
    };

    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (theme !== "auto" || typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme]);

  useEffect(() => {
    shouldPlayRef.current = hasStarted && isInView && isPageVisible;
  }, [hasStarted, isInView, isPageVisible]);

  useEffect(() => {
    if (!shouldReduceMotion) {
      return;
    }

    setCompletedLines(lines);
    setTypingDraft(null);

    if (!calledOnCompleteRef.current) {
      calledOnCompleteRef.current = true;
      onComplete?.();
    }
  }, [shouldReduceMotion, lines, onComplete]);

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    let loopTimeout = 0;

    const tick = () => {
      if (!shouldPlayRef.current) {
        return;
      }

      const machine = machineRef.current;
      if (machine.finished) {
        return;
      }

      const currentLines = linesRef.current;
      if (machine.lineIndex >= currentLines.length) {
        machine.finished = true;
        onCompleteRef.current?.();

        if (loopRef.current) {
          loopTimeout = window.setTimeout(() => {
            machineRef.current = createMachine();
            setCompletedLines([]);
            setTypingDraft(null);
          }, LOOP_PAUSE_MS);
        }
        return;
      }

      const line = currentLines[machine.lineIndex];
      const isCommand = line.type === "command";
      const delay = line.delay ?? (isCommand ? 0 : OUTPUT_DEFAULT_DELAY_MS);

      machine.phaseElapsed += TICK_MS;

      if (machine.phase === "delay") {
        if (machine.phaseElapsed < delay) {
          return;
        }

        if (isCommand) {
          machine.phase = "typing";
          machine.phaseElapsed = 0;
          setTypingDraft({ chars: 0, line });
        } else {
          setCompletedLines((prev) => [...prev, line]);
          machine.lineIndex += 1;
          machine.phase = "delay";
          machine.phaseElapsed = 0;
        }
        return;
      }

      const msPerChar = 1000 / typingSpeedRef.current;
      const charsToShow = Math.min(
        line.text.length,
        Math.floor(machine.phaseElapsed / msPerChar),
      );
      setTypingDraft({ chars: charsToShow, line });

      if (charsToShow >= line.text.length) {
        setCompletedLines((prev) => [...prev, line]);
        setTypingDraft(null);
        machine.lineIndex += 1;
        machine.phase = "delay";
        machine.phaseElapsed = 0;
      }
    };

    const interval = window.setInterval(tick, TICK_MS);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(loopTimeout);
    };
  }, [shouldReduceMotion]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [completedLines, typingDraft]);

  const showIdleHint =
    isInteractive && completedLines.length === 0 && !typingDraft;

  return (
    <div
      aria-label={`${title} terminal`}
      className={cn(
        "relative overflow-hidden rounded-xl border shadow-lg",
        styles.border,
        className,
      )}
      ref={containerRef}
      role="group"
    >
      {isInteractive ? (
        <button
          aria-label={`Run ${title} session`}
          className="focus-ring absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-inset"
          onClick={() => setHasStarted(true)}
          type="button"
        />
      ) : null}
      <div
        className={cn(
          "flex items-center gap-3 border-b px-4 py-2.5",
          styles.chrome,
          styles.border,
        )}
      >
        {showTrafficLights ? (
          <div
            aria-hidden={hasLightHandlers ? undefined : "true"}
            className={cn(
              "flex items-center gap-2",
              hasLightHandlers &&
                "gap-3 pointer-coarse:gap-7 pointer-coarse:py-1",
            )}
          >
            {onClose ? (
              <button
                aria-label="Close terminal"
                className={cn(
                  TRAFFIC_LIGHT_CLASS,
                  LIGHT_BUTTON,
                  "bg-destructive",
                )}
                onClick={(event) => {
                  event.stopPropagation();
                  onClose();
                }}
                type="button"
              />
            ) : (
              <span
                aria-hidden="true"
                className={cn(TRAFFIC_LIGHT_CLASS, "bg-destructive")}
              />
            )}
            {onMinimize ? (
              <button
                aria-label="Minimize terminal"
                className={cn(TRAFFIC_LIGHT_CLASS, LIGHT_BUTTON, "bg-warning")}
                onClick={(event) => {
                  event.stopPropagation();
                  onMinimize();
                }}
                type="button"
              />
            ) : (
              <span
                aria-hidden="true"
                className={cn(TRAFFIC_LIGHT_CLASS, "bg-warning")}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(TRAFFIC_LIGHT_CLASS, "bg-success")}
            />
          </div>
        ) : null}
        <p
          className={cn(
            "flex-1 truncate text-center font-medium text-xs",
            styles.title,
          )}
        >
          {title}
        </p>
        {showTrafficLights ? (
          <span aria-hidden="true" className="w-14" />
        ) : null}
      </div>

      <div
        className={cn(
          "overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed sm:text-sm",
          styles.body,
        )}
        ref={scrollRef}
        style={{ maxHeight: resolvedMaxHeight }}
      >
        <pre
          aria-hidden={shouldReduceMotion ? undefined : "true"}
          className="whitespace-pre-wrap break-words font-mono"
        >
          {completedLines.map((line) => (
            <div className="flex flex-wrap gap-2" key={line.id}>
              {line.type === "command" ? (
                <>
                  <span className={styles.prompt}>{prompt}</span>
                  <span className={styles.command}>{line.text}</span>
                </>
              ) : (
                <span className={getLineToneClass(line.type, styles)}>
                  {line.text}
                </span>
              )}
            </div>
          ))}
          {typingDraft ? (
            <div className="flex flex-wrap gap-2">
              <span className={styles.prompt}>{prompt}</span>
              <span className={styles.command}>
                {typingDraft.line.text.slice(0, typingDraft.chars)}
                <span
                  aria-hidden="true"
                  className={cn(
                    "mac-terminal-caret ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[0.15em] align-middle",
                    styles.caret,
                  )}
                />
              </span>
            </div>
          ) : null}
          {showIdleHint ? (
            <span className={styles.comment}>
              Click or press Enter to run this session
            </span>
          ) : null}
        </pre>
        {!shouldReduceMotion && (
          <div aria-live="off" className="sr-only">
            <pre className="whitespace-pre-wrap">
              {lines.map((line) => line.text).join("\n")}
            </pre>
          </div>
        )}
      </div>

      {!shouldReduceMotion && (
        <style>{`
          @keyframes mac-terminal-caret-blink {
            0%, 49% { opacity: 1; }
            50%, 100% { opacity: 0; }
          }
          .mac-terminal-caret {
            animation: mac-terminal-caret-blink 1s steps(1) infinite;
          }
        `}</style>
      )}
    </div>
  );
}
