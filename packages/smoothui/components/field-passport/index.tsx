"use client";

import { cn } from "@repo/smoothui-utils";
import { Aperture } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import styles from "./material.module.css";
import { type PassportStamp, Stamp } from "./stamps";
import { type PassportTicket, Ticket } from "./ticket";

export type { PassportStamp } from "./stamps";
export type { PassportTicket } from "./ticket";

export interface FieldPassportProps {
  brand?: string;
  className?: string;
  coverMark?: ReactNode;
  coverTitle?: readonly string[];
  defaultOpen?: boolean;
  issued?: string;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  pageTitle?: string;
  stamps: readonly PassportStamp[];
  ticket: PassportTicket;
}

const CLUB = ["Passport", "Pasaporte", "Passaporto", "Passeport"] as const;

const PAPER =
  "bg-muted text-foreground dark:bg-smooth-1000 dark:text-smooth-100";
const PAPER_PATTERN =
  "pointer-events-none absolute inset-0 select-none bg-[radial-gradient(circle,currentColor_0.9px,transparent_1.7px)] bg-size-[6cqi_7cqi] opacity-[.055]";

const LEATHER =
  "bg-smooth-1000 text-smooth-100 dark:bg-smooth-100 dark:text-smooth-900 dark:border dark:border-foreground/20";

export default function FieldPassport({
  brand = "Smooth",
  className,
  coverMark,
  coverTitle = CLUB,
  defaultOpen = false,
  issued = "ISS 2026",
  onOpenChange,
  open,
  pageTitle = "Entry stamps",
  stamps,
  ticket,
}: FieldPassportProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [peek, setPeek] = useState(false);
  const [stamp, setStamp] = useState<number | null>(null);
  const openNow = open ?? internalOpen;
  const activeStamp = openNow ? stamp : null;
  const toggleButton = useRef<HTMLButtonElement>(null);
  const bookId = useId();

  useEffect(() => {
    if (activeStamp === null) {
      return;
    }
    const dismissOutside = (event: PointerEvent) => {
      if (
        !(
          event.target instanceof Element &&
          event.target.closest("[data-passport-stamp]")
        )
      ) {
        setStamp(null);
      }
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [activeStamp]);

  const setOpen = (next: boolean) => {
    setPeek(false);
    setStamp(null);
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <section
      aria-label="Field Passport"
      className={cn(
        "group/passport @container relative grid w-full justify-items-center gap-6 py-10 md:gap-8 md:py-14",
        className,
      )}
      data-open={openNow}
      data-passport=""
    >
      <button
        aria-controls={bookId}
        aria-expanded={openNow}
        className="focus-ring state-transition peer order-2 min-h-10 rounded-md border border-input bg-card px-3.5 text-card-foreground text-sm outline-none hover:bg-muted"
        data-passport-toggle=""
        data-peek={peek && !openNow}
        onBlur={() => setPeek(false)}
        onFocus={(event) => {
          if (!openNow && event.currentTarget.matches(":focus-visible")) {
            setPeek(true);
          }
        }}
        onPointerMove={(event) => {
          if (!(openNow || peek) && event.pointerType === "mouse") {
            setPeek(true);
          }
        }}
        onPointerLeave={() => setPeek(false)}
        onClick={() => setOpen(!openNow)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && openNow) {
            setOpen(false);
          }
        }}
        ref={toggleButton}
        type="button"
      >
        {openNow ? "Close" : "Open"}
      </button>

      <div
        className="pointer-events-none relative order-1 grid w-full justify-items-center [--passport-light:0] peer-data-[peek=true]:[--passport-drift:running] peer-data-[peek=true]:[--passport-light:1]"
        id={bookId}
      >
        <div
          className={cn(
            "@container relative aspect-[360/522] w-[min(42cqi,20rem)] origin-[48%_50%] transition-transform duration-500 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none",
            openNow && "translate-x-[43%] -rotate-1",
          )}
          data-passport-spread=""
        >
          <div
            aria-hidden="true"
            className={cn(
              styles.fringe,
              "pointer-events-none absolute top-[9%] right-[-8%] bottom-[10%] w-[17%] rounded-[50%] bg-[linear-gradient(to_bottom,var(--color-green),var(--color-amber)_29%,var(--color-brand)_49%,var(--color-blue)_74%,transparent)] opacity-[calc(var(--passport-light)*.83)] blur-[12px] transition-opacity duration-500 group-data-[open=true]/passport:opacity-0 group-data-[open=true]/passport:duration-200 motion-reduce:transition-none group-data-[open=true]/passport:[--passport-drift:paused]",
            )}
            data-passport-glow=""
          />
          <div className="transform-3d absolute inset-0 [perspective-origin:50%_50%] [perspective:1300px]">
            <div
              className={cn("absolute inset-0 rounded-r-lg shadow-lg", LEATHER)}
            />
            <div
              className={cn(
                "absolute inset-x-[.7%] top-[.55%] bottom-[1.4%] overflow-visible rounded-r-md border-border border-y",
                PAPER,
              )}
              data-passport-paper=""
            >
              <div aria-hidden="true" className={PAPER_PATTERN} />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/5 bg-linear-to-r from-current/15 via-current/5 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.4%] bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_1px,var(--color-border)_2px)] opacity-75"
              />
              <div
                aria-hidden={!openNow}
                className="absolute inset-0"
                inert={!openNow}
              >
                <p className="absolute inset-x-5 top-[6%] m-0 text-center font-mono text-[3.4cqi] uppercase tracking-wide opacity-70">
                  {pageTitle}
                </p>
                {stamps.slice(0, 5).map((value, i) => (
                  <Stamp
                    index={i}
                    key={value.label}
                    onEscape={() => {
                      setOpen(false);
                      toggleButton.current?.focus();
                    }}
                    onOpenChange={(next) => {
                      if (next) {
                        setStamp(i);
                      } else {
                        setStamp((current) => (current === i ? null : current));
                      }
                    }}
                    open={activeStamp === i}
                    stamp={value}
                  />
                ))}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-[4%] text-center font-mono text-[3.5cqi] opacity-60"
                >
                  3
                </span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className={cn(
                "transform-3d pointer-events-none absolute inset-x-[.8%] top-[.45%] bottom-[1.5%] z-10 origin-left transition-transform motion-reduce:transition-none",
                openNow
                  ? "duration-[550ms] ease-[cubic-bezier(.5,0,.1,1.15)] [transform:translateZ(1px)_rotateY(-90deg)]"
                  : "duration-[460ms] ease-[cubic-bezier(.5,0,.1,1)] [transform:translateZ(1px)_rotateY(0deg)]",
              )}
              data-passport-leaf=""
            >
              <div className="backface-hidden absolute inset-0 overflow-hidden rounded-r-md bg-muted">
                <span className={PAPER_PATTERN} />
                <span className="absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-current/10 to-transparent" />
              </div>
              <div className="backface-hidden absolute inset-0 overflow-hidden rounded-l-md bg-muted [transform:rotateY(180deg)]">
                <span className={PAPER_PATTERN} />
                <span className="absolute inset-y-0 right-0 w-1/4 bg-linear-to-l from-current/10 to-transparent" />
              </div>
            </div>

            <div
              className={cn(
                "transform-3d pointer-events-none absolute inset-x-0 top-0 bottom-[1.8%] z-20 origin-left transition-transform duration-500 motion-reduce:transition-none",
                openNow
                  ? "ease-[cubic-bezier(.3,0,.1,1.05)] [transform:translateZ(2px)_rotateY(-160deg)]"
                  : "ease-[cubic-bezier(.3,0,.1,1)] [transform:translateZ(2px)_rotateY(0deg)]",
              )}
              data-passport-cover=""
            >
              <div
                className={cn(
                  "backface-hidden absolute inset-0 overflow-hidden rounded-r-lg font-mono",
                  LEATHER,
                )}
                inert={openNow}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1/2 bg-linear-to-br from-transparent to-current opacity-[.055] blur-lg"
                />
                <header className="absolute top-[6%] right-[9%] flex gap-[6cqi] text-[3.8cqi] uppercase leading-[1.65]">
                  <span>{brand}</span>
                  <span>
                    {coverTitle.slice(0, 4).map((line) => (
                      <span className="block" key={line}>
                        {line}
                      </span>
                    ))}
                  </span>
                </header>
                <span
                  aria-hidden="true"
                  className="-translate-1/2 absolute top-1/2 left-1/2 grid size-[13cqi] place-items-center"
                >
                  {coverMark ?? (
                    <Aperture className="size-full" strokeWidth={1.4} />
                  )}
                </span>
                <span className="absolute right-[9%] bottom-[5%] text-[3.3cqi] uppercase">
                  {issued}
                </span>
              </div>
              <div
                className={cn(
                  "backface-hidden absolute inset-0 rounded-l-lg [transform:rotateY(180deg)]",
                  LEATHER,
                )}
                inert={!openNow}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 right-0 w-[8%] bg-linear-to-l from-current to-transparent opacity-[.075]"
                />
                <Ticket ticket={ticket} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
