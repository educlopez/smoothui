"use client";

import {
  BrewInstallIcon,
  ClaudeInstallIcon,
  NpxInstallIcon,
} from "@docs/components/landing/logos/install-method-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/shadcn-ui/components/ui/dropdown-menu";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import { useHydrationSafeReducedMotion } from "@repo/smoothui/lib/hydration-motion";
import { AnimatePresence, motion } from "motion/react";
import {
  IconCheckFill24,
  IconChevronDownFill24,
  IconCopy2Fill24,
} from "nucleo-core-fill-24";
import type { ComponentType, SVGProps } from "react";
import { useEffect, useRef, useState } from "react";

const INSTALL_METHODS = [
  {
    command: "brew install --cask educlopez/tap/ui-craft",
    followUp: "Then run ui-craft install",
    Icon: BrewInstallIcon,
    id: "brew",
    label: "brew",
  },
  {
    command: "npx skills add educlopez/ui-craft",
    Icon: NpxInstallIcon,
    id: "npx",
    label: "npx",
  },
  {
    command: "/plugin install ui-craft",
    Icon: ClaudeInstallIcon,
    id: "claude",
    label: "Claude",
  },
] as const;

type InstallMethodId = (typeof INSTALL_METHODS)[number]["id"];
type InstallMethodIcon = ComponentType<SVGProps<SVGSVGElement>>;

interface UiCraftInstallSelectorProps {
  className?: string;
  defaultMethod?: InstallMethodId;
}

function MethodIcon({
  icon: Icon,
  className,
}: {
  icon: InstallMethodIcon;
  className?: string;
}) {
  return <Icon className={cn("text-current", className)} />;
}

export function UiCraftInstallSelector({
  className,
  defaultMethod = "brew",
}: UiCraftInstallSelectorProps) {
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  const play = useInterfaceSound();
  const [methodId, setMethodId] = useState<InstallMethodId>(defaultMethod);
  const [copied, setCopied] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);

  const method =
    INSTALL_METHODS.find((item) => item.id === methodId) ?? INSTALL_METHODS[0];

  useEffect(() => {
    const ghost = ghostRef.current;
    const wrapper = wrapRef.current;
    if (!(ghost && wrapper)) {
      return;
    }
    const sizeToCommand = () => {
      wrapper.style.width = `${ghost.offsetWidth}px`;
      setScrollable(ghost.offsetWidth > wrapper.clientWidth);
    };
    const observer = new ResizeObserver(sizeToCommand);
    observer.observe(ghost);
    observer.observe(wrapper);
    sizeToCommand();
    return () => observer.disconnect();
  }, []);

  const copy = async () => {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(method.command);
      setCopied(true);
      play("success");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
      setCopyFailed(true);
      play("error");
    }
  };

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className="inline-flex max-w-full items-center gap-1 rounded-xl border border-border bg-muted/60 py-1.5 pr-1 pl-1.5 shadow-[0_1px_2px_oklch(0%_0_0/0.08)] backdrop-blur-md">
        <DropdownMenu>
          <DropdownMenuTrigger className="focus-ring state-transition inline-flex pointer-coarse:min-h-10 pointer-coarse:min-w-10 shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-foreground text-sm outline-none hover:bg-muted/60">
            <MethodIcon className="text-muted-foreground" icon={method.Icon} />
            <span className="max-sm:sr-only">{method.label}</span>
            <IconChevronDownFill24
              aria-hidden
              className="size-3.5 text-muted-foreground"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="min-w-[9.5rem] rounded-xl p-1 shadow-[0_1px_2px_oklch(0%_0_0/0.04),0_8px_28px_oklch(0%_0_0/0.12)]"
            sideOffset={8}
          >
            {INSTALL_METHODS.map((item) => {
              const isSelected = item.id === methodId;

              return (
                <DropdownMenuItem
                  className="gap-2 rounded-lg px-2 py-1.5 font-medium text-[13px]"
                  key={item.id}
                  onSelect={() => {
                    setMethodId(item.id);
                    setCopied(false);
                    setCopyFailed(false);
                  }}
                >
                  <MethodIcon
                    className="text-muted-foreground"
                    icon={item.Icon}
                  />
                  <span className="flex-1 text-left">{item.label}</span>
                  <svg
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 shrink-0 text-brand",
                      isSelected ? "opacity-100" : "opacity-0",
                    )}
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.4"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <span aria-hidden className="my-1 w-px self-stretch bg-border" />

        <span
          aria-hidden
          className="select-none pl-1 font-mono text-muted-foreground text-sm"
        >
          $
        </span>

        <span
          // Narrow screens: the label collapses to its icon for room, and the
          // fade tells people the command continues past the edge.
          className="max-sm:mask-r-from-[calc(100%-1.5rem)] relative block min-w-0 max-w-[min(100vw-8rem,28rem)] overflow-hidden"
          ref={wrapRef}
          style={
            shouldReduceMotion
              ? undefined
              : { transition: "width 400ms cubic-bezier(0.32, 0.72, 0, 1)" }
          }
        >
          <span
            aria-hidden
            className="pointer-events-none invisible absolute whitespace-nowrap font-mono text-sm"
            ref={ghostRef}
          >
            {method.command}
          </span>
          <code
            className="focus-ring block max-w-full overflow-x-auto whitespace-nowrap rounded-sm font-mono text-foreground text-sm outline-none [scrollbar-width:none] focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
            key={method.id}
            tabIndex={scrollable ? 0 : undefined}
          >
            {method.command}
          </code>
        </span>

        <button
          aria-label="Copy install command"
          className="group focus-ring state-transition relative flex pointer-coarse:size-10 size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted/60 hover:text-foreground"
          data-sui-sound="off"
          onClick={copy}
          type="button"
        >
          <AnimatePresence initial={false} mode="wait">
            {copied ? (
              <motion.span
                animate={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
                }
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.6 }
                }
                key="check"
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { damping: 28, stiffness: 500, type: "spring" }
                }
              >
                <IconCheckFill24
                  aria-hidden
                  className="size-4 text-brand-ink"
                />
              </motion.span>
            ) : (
              <motion.span
                animate={{ opacity: 1 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, scale: 0.6 }
                }
                initial={{ opacity: 1 }}
                key="copy"
              >
                <IconCopy2Fill24 className="size-4" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <span
        className={copyFailed ? "text-destructive text-sm" : "sr-only"}
        role="status"
      >
        {copyFailed
          ? "Copy failed. Select the command to copy it manually."
          : null}
        {copied ? "Copied to clipboard" : null}
      </span>
      {"followUp" in method && method.followUp ? (
        <p className="font-mono text-muted-foreground text-xs">
          {method.followUp}
        </p>
      ) : null}
    </div>
  );
}
