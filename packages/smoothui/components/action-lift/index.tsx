"use client";

import { cn } from "@repo/smoothui-utils";
import { Plus } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "../../lib/animation";

export interface ActionLiftItem {
  disabled?: boolean;
  icon?: ReactNode;
  label: string;
  value: string;
}

export type ActionLiftProps = ComponentPropsWithRef<"div"> & {
  actions: readonly ActionLiftItem[];
  /** A selection closes the tray before this callback runs. */
  onAction: (value: string) => void;
  label?: string;
};

const veilTransition = { duration: 0.18, ease: EASE_OUT };
const tileTransition = { ...SPRING_DEFAULT, bounce: 0, duration: 0.24 };
const step = 0.035;

function dismissOnEscape(event: KeyboardEvent, dismiss: () => void) {
  if (!event.defaultPrevented && event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  }
}

interface TrayProps {
  actions: readonly ActionLiftItem[];
  id: string;
  label: string;
  onDismiss: () => void;
  onPick: (value: string) => void;
  reduced: boolean;
}

function ActionTray({
  actions,
  id,
  label,
  onDismiss,
  onPick,
  reduced,
}: TrayProps) {
  const panel = useRef<HTMLElement>(null);
  const isPresent = useIsPresent();
  useEffect(() => {
    panel.current
      ?.querySelector<HTMLButtonElement>("button:not(:disabled)")
      ?.focus();
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10"
      inert={!isPresent}
    >
      <motion.button
        animate={{ opacity: 1 }}
        aria-hidden="true"
        aria-label="Dismiss actions"
        className="pointer-events-auto absolute inset-0 cursor-default rounded-[inherit] bg-background/45 backdrop-blur-md"
        exit={{ opacity: 0 }}
        initial={reduced ? false : { opacity: 0 }}
        onClick={onDismiss}
        tabIndex={-1}
        transition={reduced ? DURATION_INSTANT : veilTransition}
        type="button"
      />

      <section
        aria-label={label}
        className="absolute inset-x-3 top-16 bottom-3 grid auto-rows-min @sm:grid-cols-4 grid-cols-2 gap-2 overflow-auto overscroll-contain p-1 sm:inset-x-5"
        data-action-lift-tray=""
        id={id}
        ref={panel}
      >
        {actions.map((action, index) => (
          <motion.button
            animate={{ opacity: 1, y: 0 }}
            className="focus-ring state-transition pointer-events-auto flex @sm:aspect-[0.86] aspect-[1.25] min-h-20 min-w-0 flex-col items-start justify-between gap-2 rounded-xl bg-secondary p-3 text-start text-secondary-foreground outline-none hover:bg-card hover:text-card-foreground hover:shadow-sm focus-visible:bg-card focus-visible:text-card-foreground active:bg-primary disabled:cursor-not-allowed disabled:opacity-50 sm:p-4"
            disabled={action.disabled}
            exit={{
              opacity: 0,
              transition: reduced ? DURATION_INSTANT : veilTransition,
              y: reduced ? 0 : 10,
            }}
            initial={reduced ? false : { opacity: 0, y: 18 }}
            key={action.value}
            onClick={() => onPick(action.value)}
            onKeyDown={(event) => dismissOnEscape(event, onDismiss)}
            transition={
              reduced
                ? DURATION_INSTANT
                : { ...tileTransition, delay: Math.min(index, 6) * step }
            }
            type="button"
          >
            {action.icon === null || action.icon === undefined ? null : (
              <span aria-hidden="true" className="mb-auto flex [&_svg]:size-4">
                {action.icon}
              </span>
            )}
            <span className="mt-auto max-w-[12ch] break-words font-medium text-sm leading-tight">
              {action.label}
            </span>
          </motion.button>
        ))}
      </section>
    </div>
  );
}

export default function ActionLift({
  actions,
  children,
  className,
  label = "Quick actions",
  onAction,
  ...props
}: ActionLiftProps) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion() === true;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const available = actions.some((action) => !action.disabled);
  const expanded = open && available;

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      {...props}
      className={cn(
        "@container relative isolate min-h-72 overflow-hidden rounded-2xl bg-background",
        className,
      )}
    >
      <div inert={expanded}>{children}</div>
      <button
        aria-controls={expanded ? id : undefined}
        aria-expanded={expanded}
        aria-label={expanded ? `Close ${label.toLowerCase()}` : label}
        className={cn(
          "focus-ring state-transition absolute top-3 left-1/2 z-20 grid size-11 -translate-x-1/2 place-items-center rounded-full outline-none disabled:cursor-not-allowed disabled:opacity-50",
          expanded
            ? "bg-foreground text-background"
            : "bg-card text-card-foreground hover:bg-secondary",
        )}
        disabled={!available}
        onClick={() => {
          if (expanded) {
            close();
          } else {
            setOpen(true);
          }
        }}
        onKeyDown={(event) => {
          if (expanded) {
            dismissOnEscape(event, close);
          }
        }}
        ref={trigger}
        type="button"
      >
        <motion.span
          animate={{ rotate: expanded ? 45 : 0 }}
          className="flex"
          initial={false}
          transition={reduced ? DURATION_INSTANT : tileTransition}
        >
          <Plus aria-hidden="true" size={18} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {expanded ? (
          <ActionTray
            actions={actions}
            id={id}
            key="tray"
            label={label}
            onDismiss={close}
            onPick={(value) => {
              close();
              onAction(value);
            }}
            reduced={reduced}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
