"use client";

import { cn } from "@repo/smoothui-utils";
import {
  TooltipContent as TooltipPrimitivePopup,
  Tooltip as TooltipPrimitiveRoot,
  TooltipTrigger as TooltipPrimitiveTrigger,
} from "@ui-sdk/react/tooltip";
import {
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useState,
} from "react";

const DEFAULT_DELAY = 400;

export interface TooltipProps {
  /** Trigger element */
  children: ReactNode;
  /** Additional CSS class names for the tooltip content */
  className?: string;
  /** Tooltip label / content */
  content: ReactNode;
  /** Hover open delay in ms */
  delay?: number;
  /** Callback when the open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Controlled open state */
  open?: boolean;
  /** Preferred side of the trigger */
  side?: "top" | "right" | "bottom" | "left";
  /** Distance in px from the trigger */
  sideOffset?: number;
}

export interface TooltipContentProps {
  /** Tooltip label / content */
  children?: ReactNode;
  /** Additional CSS class names */
  className?: string;
  /** Preferred side of the trigger */
  side?: "top" | "right" | "bottom" | "left";
  /** Distance in px from the trigger */
  sideOffset?: number;
}

const POPUP_CLASS =
  "origin-[var(--transform-origin,center)] rounded-md border overlay-surface bg-popover px-3 py-1.5 text-popover-foreground text-xs outline-none transition-[opacity,transform] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0";

const renderTrigger = (trigger: ReactNode) =>
  isValidElement(trigger) ? (
    <TooltipTrigger render={trigger as ReactElement} />
  ) : (
    <TooltipTrigger>{trigger}</TooltipTrigger>
  );

const TooltipDelayContext = createContext(DEFAULT_DELAY);
export const TooltipProvider = ({
  children,
  delay = DEFAULT_DELAY,
}: {
  children?: ReactNode;
  delay?: number;
}) => (
  <TooltipDelayContext.Provider value={delay}>
    {children}
  </TooltipDelayContext.Provider>
);

export const TooltipTrigger = TooltipPrimitiveTrigger;

const TooltipRoot = (props: ComponentProps<typeof TooltipPrimitiveRoot>) => {
  const delay = useContext(TooltipDelayContext);
  return <TooltipPrimitiveRoot delay={delay} {...props} />;
};

/**
 * Tooltip content — Portal + Positioner + Popup.
 * CSS enter/exit via Base UI starting/ending styles (no Motion — Popup
 * must receive Base UI's open styles or it stays `display: none`).
 */
export const TooltipContent = ({
  className,
  side = "top",
  sideOffset = 4,
  children,
}: TooltipContentProps) => (
  <TooltipPrimitivePopup
    side={side}
    sideOffset={sideOffset}
    className={cn(POPUP_CLASS, className)}
    data-slot="tooltip-content"
  >
    {children}
  </TooltipPrimitivePopup>
);

/**
 * SmoothUI Tooltip — UI SDK edition.
 * Convenience wraps Provider + Root + Trigger + Content.
 */
export default function Tooltip({
  children,
  content,
  side = "top",
  sideOffset = 4,
  delay = DEFAULT_DELAY,
  className,
  open,
  onOpenChange,
}: TooltipProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const handleOpenChange = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <TooltipProvider delay={delay}>
      <TooltipRoot onOpenChange={handleOpenChange} open={isOpen}>
        {renderTrigger(children)}
        <TooltipContent
          className={className}
          side={side}
          sideOffset={sideOffset}
        >
          {content}
        </TooltipContent>
      </TooltipRoot>
    </TooltipProvider>
  );
}
