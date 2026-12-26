"use client";

import { cn } from "@repo/smoothui-utils";
import { Folder, Hand, Network, Plus, ShieldAlert } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_IN_OUT, EASE_OUT } from "../../lib/animation";

export interface BackplateComposerProps {
  className?: string;
  onApprovalChange?: (required: boolean) => void;
  onAttach?: () => void;
  onConnect?: () => void;
  onPickProject?: () => void;
  projectLabel?: string;
  providers?: ReactNode;
}

const HANDOFF = { duration: 0.4, ease: EASE_IN_OUT };
const LABEL = {
  enter: { filter: "blur(2.5px)", opacity: 0, y: 1.5 },
  exit: { filter: "blur(2.5px)", opacity: 0, y: -1.5 },
  rest: { filter: "blur(0px)", opacity: 1, y: 0 },
};

export default function BackplateComposer({
  className,
  providers,
  projectLabel = "Select a project",
  onConnect,
  onPickProject,
  onAttach,
  onApprovalChange,
}: BackplateComposerProps) {
  const reduced = useReducedMotion();
  const [connected, setConnected] = useState(false);
  const [approval, setApproval] = useState(true);
  const progress = useMotionValue(0);
  const reveal = useTransform(progress, [0.2, 0.82], [0, 1]);
  const composerY = useMotionTemplate`translateY(calc(var(--tray-depth) * ${reveal}))`;
  const trayOpacity = useTransform(progress, [0, 0.5, 1], [1, 0.84, 1]);
  const appsOpacity = useTransform(progress, [0, 0.42], [1, 0]);
  const appsY = useTransform(progress, [0, 0.45], [0, -6]);
  const appsBlur = useTransform(
    progress,
    [0, 0.42],
    ["blur(0px)", "blur(2px)"],
  );
  const projectOpacity = useTransform(progress, [0.5, 0.98], [0, 1]);
  const projectY = useTransform(progress, [0.53, 1], [5, 0]);
  const projectBlur = useTransform(
    progress,
    [0.5, 1],
    ["blur(2px)", "blur(0px)"],
  );
  const active = useRef<ReturnType<typeof animate> | null>(null);
  const project = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => active.current?.stop(), []);

  function connect(keyboard: boolean) {
    if (connected) {
      return;
    }
    setConnected(true);
    onConnect?.();
    const focusNext = () => {
      if (keyboard) {
        (onPickProject ? project.current : input.current)?.focus({
          preventScroll: true,
        });
      }
    };
    if (reduced) {
      progress.set(1);
      requestAnimationFrame(focusNext);
    } else {
      active.current = animate(progress, 1, {
        ...HANDOFF,
        onComplete: focusNext,
      });
    }
  }

  return (
    <div
      className={cn(
        "relative isolate w-full max-w-[25rem] pb-(--tray-depth) [--tray-depth:2rem] pointer-coarse:[--tray-depth:var(--sui-control)]",
        className,
      )}
      data-backplate-composer=""
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl bg-muted shadow-sm"
        data-composer-tray=""
        style={{ opacity: trayOpacity }}
      />
      <motion.button
        className="focus-ring group absolute inset-x-1 top-0 flex h-(--tray-depth) items-center gap-1.5 rounded-xl px-2.5 text-left text-muted-foreground text-xs outline-none focus-visible:ring-inset enabled:hover:text-foreground"
        data-composer-project=""
        disabled={!(connected && onPickProject)}
        inert={!connected}
        onClick={onPickProject}
        ref={project}
        style={{ filter: projectBlur, opacity: projectOpacity, y: projectY }}
        type="button"
      >
        <Folder
          aria-hidden="true"
          className="size-3.5 fill-brand/20 text-brand"
        />
        <span className="relative grid">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              animate={LABEL.rest}
              className="col-start-1 row-start-1 whitespace-nowrap"
              data-composer-label=""
              exit={reduced ? LABEL.rest : LABEL.exit}
              initial={reduced ? false : LABEL.enter}
              key={projectLabel}
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.2, ease: EASE_OUT }
              }
            >
              {projectLabel}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.button>
      <motion.button
        className="focus-ring state-transition absolute inset-x-1 bottom-0 flex h-(--tray-depth) items-center gap-1.5 rounded-xl px-2.5 text-left text-muted-foreground text-xs outline-none hover:text-foreground focus-visible:ring-inset"
        data-composer-apps=""
        inert={connected}
        onClick={(event) => connect(event.detail === 0)}
        style={{ filter: appsBlur, opacity: appsOpacity, y: appsY }}
        type="button"
      >
        {providers ?? <Network aria-hidden="true" className="size-3.5" />}
        <span data-composer-label="">Connect apps</span>
      </motion.button>
      <motion.div
        className="relative z-10 rounded-md border border-input bg-card p-2 text-foreground shadow-xs"
        data-composer-body=""
        style={{ transform: composerY }}
      >
        <textarea
          aria-label="Message"
          className="focus-ring block min-h-14 w-full resize-none rounded-sm bg-transparent px-1 py-0 text-base outline-none placeholder:text-muted-foreground md:pointer-fine:text-sm"
          placeholder="Start by typing…"
          ref={input}
        />
        <div className="flex items-center gap-0.5">
          {onAttach ? (
            <button
              type="button"
              aria-label="Add attachments"
              className="focus-ring state-transition grid pointer-coarse:size-(--sui-control) size-8 place-items-center rounded-lg outline-none hover:bg-muted"
              onClick={onAttach}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            aria-pressed={approval}
            aria-label="Request approval"
            onClick={() => {
              setApproval(!approval);
              onApprovalChange?.(!approval);
            }}
            className="focus-ring state-transition relative grid min-h-8 pointer-coarse:min-h-(--sui-control) max-w-full items-center rounded-lg px-2 text-left text-xs outline-none"
          >
            <motion.span
              aria-hidden="true"
              animate={{
                opacity: approval ? 0 : 1,
                scaleX: approval ? 0.88 : 1,
              }}
              className="pointer-events-none absolute inset-x-0 inset-y-1 origin-left rounded-md bg-destructive/12"
              initial={false}
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.26, ease: EASE_OUT }
              }
            />
            <span className="relative grid">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  animate={LABEL.rest}
                  className={cn(
                    "col-start-1 row-start-1 flex items-center gap-1.5 whitespace-nowrap",
                    approval ? "text-muted-foreground" : "text-destructive-ink",
                  )}
                  data-composer-label=""
                  exit={reduced ? LABEL.rest : LABEL.exit}
                  initial={reduced ? false : LABEL.enter}
                  key={String(approval)}
                  transition={
                    reduced
                      ? DURATION_INSTANT
                      : { duration: 0.24, ease: EASE_IN_OUT }
                  }
                >
                  {approval ? (
                    <Hand aria-hidden="true" className="size-3.5" />
                  ) : (
                    <ShieldAlert aria-hidden="true" className="size-3.5" />
                  )}
                  {approval ? "Request approval" : "Unrestricted access"}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
