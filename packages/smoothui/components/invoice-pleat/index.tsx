"use client";
import { cn } from "@repo/smoothui-utils";
import { ArrowDownToLine, FileText } from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { EASE_LINEAR, EASE_OUT } from "../../lib/animation";
import { foldPose } from "./fold";

export interface InvoiceLine {
  label: string;
  value: string;
}
export interface InvoicePleatProps {
  className?: string;
  downloadUrl?: string;
  invoiceNumber: string;
  items: readonly InvoiceLine[];
  portrait?: ReactNode;
  total: string;
}
interface Launch {
  dx: number;
  dy: number;
  sx: number;
  sy: number;
}
const paper =
  "absolute inset-0 overflow-hidden [background:var(--invoice-paper)] [color:var(--color-smooth-950)] dark:[color:var(--color-smooth-50)] [backface-visibility:hidden]";
const paperReverse =
  "absolute inset-0 [backface-visibility:hidden] [background:var(--invoice-paper)] [transform:rotateX(180deg)]";

function Surface({
  index,
  height,
  children,
  progress,
}: {
  index: number;
  height: number;
  children: ReactNode;
  progress: MotionValue<number>;
}) {
  const angle = useTransform(progress, (value) => {
    const pose = foldPose(value);
    return index === 0 ? pose.topAngle : pose.bottomAngle;
  });
  const shade = useTransform(angle, (value) =>
    Math.min(0.13, Math.abs(value) / 720),
  );
  const ink = useTransform(progress, [0.37, 0.64], [0, 1]);
  const top = (index - 1) * height;
  const outerCorners = index === 0 ? "rounded-t-sm" : "rounded-b-sm";

  if (index === 1) {
    return (
      <div
        className="relative w-full"
        data-invoice-face="middle"
        style={{ height }}
      >
        <div className={paper}>
          <motion.div style={{ opacity: ink, y: -height }}>
            {children}
          </motion.div>
        </div>
      </div>
    );
  }
  return (
    <motion.div
      className="absolute inset-x-0 [transform-style:preserve-3d]"
      data-invoice-face={index === 0 ? "top" : "bottom"}
      style={{
        height,
        rotateX: angle,
        top,
        transformOrigin: index === 0 ? "50% 100%" : "50% 0%",
      }}
    >
      <div className={cn(paper, outerCorners)}>
        <motion.div style={{ opacity: ink, y: -index * height }}>
          {children}
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-smooth-950"
          style={{ opacity: shade }}
        />
      </div>
      <div className={cn(paperReverse, outerCorners)}>
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 bg-smooth-950"
          style={{ opacity: shade }}
        />
      </div>
    </motion.div>
  );
}

export default function InvoicePleat({
  className,
  downloadUrl,
  invoiceNumber,
  items,
  portrait,
  total,
}: InvoicePleatProps) {
  const [present, setPresent] = useState(false);
  const [settled, setSettled] = useState(false);
  const [launch, setLaunch] = useState<Launch>({
    dx: 0,
    dy: 0,
    sx: 0.1,
    sy: 0.14,
  });
  const stage = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const backdrop = useRef<HTMLButtonElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const task = useRef<ReturnType<typeof animate>>(undefined);
  const active = useRef(false);
  const progress = useMotionValue(0);
  const reduced = useReducedMotion();
  const strip = Math.min(110, Math.max(94, 32 + items.length * 14));
  const x = useTransform(
    progress,
    (value) => launch.dx * (1 - foldPose(value).grow),
  );
  const y = useTransform(
    progress,
    (value) => launch.dy * (1 - foldPose(value).grow),
  );
  const scaleX = useTransform(
    progress,
    (value) => launch.sx + (1 - launch.sx) * foldPose(value).grow,
  );
  const scaleY = useTransform(
    progress,
    (value) => launch.sy + (1 - launch.sy) * foldPose(value).grow,
  );
  const veil = useTransform(progress, [0, 0.45], [0, 1]);
  const action = useTransform(progress, [0.82, 1], [0, 1]);
  const finishedSheet = useTransform(progress, (p) => (p >= 0.999 ? 1 : 0));
  const paperFaces = useTransform(progress, (p) =>
    p >= 0.999 ? "hidden" : "visible",
  );
  useEffect(() => () => task.current?.stop(), []);
  useEffect(() => {
    if (present) {
      backdrop.current?.focus({ preventScroll: true });
    }
  }, [present]);

  function open() {
    const scene = stage.current?.getBoundingClientRect();
    const initial = thumb.current?.getBoundingClientRect();
    if (!(scene && initial) || active.current) {
      return;
    }
    const width = Math.min(248, scene.width - 32);
    setLaunch({
      dx: initial.left + initial.width / 2 - (scene.left + scene.width / 2),
      dy: initial.top + initial.height / 2 - (scene.top + scene.height / 2),
      sx: initial.width / width,
      sy: initial.height / strip,
    });
    active.current = true;
    progress.jump(reduced ? 1 : 0);
    setPresent(true);
    setSettled(Boolean(reduced));
    if (!reduced) {
      task.current = animate(progress, 1, {
        duration: 0.74,
        ease: EASE_LINEAR,
        onComplete: () => setSettled(true),
      });
    }
  }

  function close() {
    if (!active.current) {
      return;
    }
    task.current?.stop();
    setSettled(false);
    const hide = () => {
      active.current = false;
      setPresent(false);
      requestAnimationFrame(() =>
        trigger.current?.focus({ preventScroll: true }),
      );
    };
    if (reduced) {
      progress.jump(0);
      hide();
    } else {
      task.current = animate(progress, 0, {
        duration: 0.48,
        ease: EASE_OUT,
        onComplete: hide,
      });
    }
  }

  function handleDialogKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      event.preventDefault();
      if (settled && download.current && event.target === backdrop.current) {
        download.current.focus({ preventScroll: true });
      } else {
        backdrop.current?.focus({ preventScroll: true });
      }
    }
  }

  const sheet = (
    <div
      className="relative grid w-full px-5 font-sans text-xs"
      style={{ gridTemplateRows: `repeat(3,${strip}px)`, height: strip * 3 }}
    >
      <div className="flex flex-col justify-center border-current/15 border-b">
        <div className="flex items-start justify-between gap-3">
          <div className="font-serif text-2xl leading-none">Invoice</div>
          {portrait ? (
            <div className="relative size-8 shrink-0 overflow-hidden rounded-full ring-1 ring-current/15 [&_img]:size-full [&_img]:object-cover">
              {portrait}
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex justify-between gap-3 text-[0.62rem] opacity-75">
          <span>Fieldwork Studio</span>
          <span className="tabular-nums">{invoiceNumber}</span>
        </div>
      </div>
      <div className="grid content-center gap-1.5">
        {items.map((item) => (
          <div className="flex justify-between gap-2" key={item.label}>
            <span>{item.label}</span>
            <span className="tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between self-start border-current/20 border-t pt-3 font-semibold">
        <span>Total paid</span>
        <span className="-rotate-6 rounded-[50%] border border-destructive/80 px-2 py-0.5 tabular-nums">
          {total}
        </span>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "relative grid min-h-[min(25rem,100dvh)] w-full place-items-center overflow-hidden px-5",
        className,
      )}
      ref={stage}
    >
      <section
        className="dark w-full max-w-[19rem] rounded-2xl bg-smooth-100 p-4 text-foreground"
        inert={present}
      >
        <h3 className="mb-3 font-semibold text-lg">Membership</h3>
        <div className="grid gap-1 text-muted-foreground text-xs">
          <div className="flex justify-between px-2 py-2">
            <span>Studio plan</span>
            <span>Monthly</span>
          </div>
          <div className="flex justify-between px-2 py-2">
            <span>Billing contact</span>
            <span>Accounts</span>
          </div>
          <div className="flex justify-between px-2 py-2">
            <span>Payment method</span>
            <span>Visa</span>
          </div>
          <button
            aria-expanded={present}
            className="focus-ring flex min-h-10 items-center gap-2 rounded-md bg-muted px-2 text-left text-foreground outline-none hover:bg-primary"
            onClick={open}
            ref={trigger}
            type="button"
          >
            <FileText aria-hidden="true" className="size-4" />
            <span className="flex-1">Get invoice</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-3 w-6 rounded-sm [background:var(--color-on-brand)]",
                present && "invisible",
              )}
              ref={thumb}
            />
          </button>
          <div className="flex justify-between px-2 py-2">
            <span>Billing cycle</span>
            <span>Dec 2026</span>
          </div>
        </div>
      </section>
      {present ? (
        <div
          aria-label="Invoice"
          aria-modal="true"
          className="absolute inset-0 z-10 grid place-items-center p-4 [perspective:760px]"
          role="dialog"
        >
          <motion.button
            aria-label="Close invoice"
            className="focus-ring absolute inset-0 bg-smooth-1000/40 outline-none focus-visible:ring-inset dark:bg-smooth-50/50"
            onClick={close}
            onKeyDown={handleDialogKey}
            ref={backdrop}
            style={{ opacity: veil }}
            type="button"
          />
          <motion.div
            className="pointer-events-none relative grid w-full max-w-[15.5rem] [--invoice-paper:color-mix(in_oklch,var(--color-on-brand)_97%,var(--color-warning))] [transform-style:preserve-3d]"
            style={{ scaleX, scaleY, x, y }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-auto relative [transform-style:preserve-3d]"
            >
              <motion.div
                className="[transform-style:preserve-3d]"
                style={{ visibility: paperFaces }}
              >
                {[1, 2, 0].map((index) => (
                  <Surface
                    height={strip}
                    index={index}
                    key={index}
                    progress={progress}
                  >
                    {sheet}
                  </Surface>
                ))}
              </motion.div>
              <motion.div
                className={cn(
                  paper,
                  "pointer-events-none inset-y-auto rounded-sm shadow-md",
                )}
                data-invoice-flat=""
                style={{
                  height: strip * 3,
                  opacity: finishedSheet,
                  top: -strip,
                }}
              >
                {sheet}
              </motion.div>
            </div>
            <div className="sr-only">
              <h3>Invoice {invoiceNumber}</h3>
              <dl>
                {items.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
              <p>Total paid: {total}</p>
            </div>
            {downloadUrl ? (
              <motion.a
                className="focus-ring absolute left-1/2 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-3 text-foreground text-xs outline-none"
                download
                href={downloadUrl}
                inert={!settled}
                onKeyDown={handleDialogKey}
                ref={download}
                style={{
                  opacity: action,
                  pointerEvents: settled ? "auto" : "none",
                  top: strip * 2 + 9,
                }}
              >
                <ArrowDownToLine aria-hidden="true" className="size-3" />
                Download invoice
              </motion.a>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}
