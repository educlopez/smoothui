"use client";
import { cn } from "@repo/smoothui-utils";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface RailDrawerItem {
  icon: ReactNode;
  label: string;
  pages: readonly string[];
}
export interface RailDrawerProps {
  className?: string;
  items: readonly RailDrawerItem[];
  onNavigate?: (page: string) => void;
}
function DrawerPanel(props: ComponentProps<typeof motion.div>) {
  const present = useIsPresent();
  return <motion.div {...props} inert={!present} />;
}

export default function RailDrawer({
  className,
  items,
  onNavigate,
}: RailDrawerProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState("Workspace");
  const reduced = useReducedMotion();
  const id = useId();
  const rail = useRef<HTMLElement>(null);
  const dismiss = () => {
    rail.current
      ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
      ?.focus();
    setOpen(null);
  };
  const t = {
    duration: reduced ? DURATION_INSTANT.duration : 0.23,
    ease: EASE_OUT,
  };
  return (
    <section
      className={cn(
        "relative isolate flex h-60 w-full max-w-[26rem] overflow-hidden rounded-xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <nav
        aria-label="Workspace sections"
        ref={rail}
        className="dark z-20 flex w-12 shrink-0 flex-col items-center gap-1 bg-smooth-100 py-2 text-foreground"
        onKeyDown={(event) => {
          if (open !== null && event.key === "Escape") {
            event.preventDefault();
            dismiss();
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setOpen(null);
          }
        }}
        onPointerLeave={(event) => {
          if (
            event.pointerType === "mouse" &&
            !(
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            )
          ) {
            setOpen(null);
          }
        }}
      >
        {items.map((item, index) => (
          <button
            aria-controls={open === index ? id : undefined}
            aria-expanded={open === index}
            aria-label={item.label}
            className={cn(
              "focus-ring grid size-10 place-items-center rounded-md outline-none [&_svg]:size-4",
              open === index
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            key={item.label}
            onClick={() => setOpen(index)}
            onKeyDown={(event) => {
              if (!["Enter", " ", "ArrowRight"].includes(event.key)) {
                return;
              }
              event.preventDefault();
              setOpen(index);
              requestAnimationFrame(() => {
                if (rail.current?.contains(document.activeElement)) {
                  rail.current
                    .querySelector<HTMLButtonElement>(
                      "[data-rail-pages]:not([inert]) button",
                    )
                    ?.focus();
                }
              });
            }}
            onFocus={() => setOpen(index)}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                setOpen(index);
              }
            }}
            type="button"
          >
            {item.icon}
          </button>
        ))}
        <AnimatePresence>
          {open !== null && items[open] ? (
            <DrawerPanel
              animate={{ opacity: 1, x: 0 }}
              className="absolute inset-y-0 left-12 w-[min(11rem,55%)] overflow-y-auto overscroll-contain border-border border-l bg-smooth-100 py-3"
              exit={{ opacity: 0, x: reduced ? 0 : -14 }}
              id={id}
              initial={reduced ? false : { opacity: 0, x: -18 }}
              transition={t}
            >
              <AnimatePresence initial={false} mode="popLayout">
                <DrawerPanel
                  data-rail-pages=""
                  animate={{ opacity: 1, y: 0 }}
                  className="grid gap-1 px-2"
                  exit={{ opacity: 0, y: reduced ? 0 : -4 }}
                  initial={reduced ? false : { opacity: 0, y: 4 }}
                  key={items[open].label}
                  transition={t}
                >
                  <p className="px-2 pt-1 pb-2 font-semibold text-xs">
                    {items[open].label}
                  </p>
                  {items[open].pages.map((item) => (
                    <button
                      className="focus-ring min-h-9 pointer-coarse:min-h-(--sui-control) rounded-md px-2 text-left text-muted-foreground text-xs outline-none hover:bg-muted hover:text-foreground"
                      key={item}
                      onClick={() => {
                        setPage(item);
                        dismiss();
                        onNavigate?.(item);
                      }}
                      type="button"
                    >
                      {item}
                    </button>
                  ))}
                </DrawerPanel>
              </AnimatePresence>
            </DrawerPanel>
          ) : null}
        </AnimatePresence>
      </nav>
      <div className="flex-1 border-border border-l px-4 py-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <span>Studio</span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">{page}</span>
        </div>
      </div>
    </section>
  );
}
