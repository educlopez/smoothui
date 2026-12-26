"use client";

import { cn } from "@repo/smoothui-utils";
import {
  PopoverClose as PopoverPrimitiveClose,
  PopoverContent as PopoverPrimitivePopup,
  Popover as PopoverPrimitiveRoot,
  PopoverTrigger as PopoverPrimitiveTrigger,
} from "@ui-sdk/react/popover";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useState,
} from "react";
import {
  OVERLAY_ENTER,
  OVERLAY_ENTER_INITIAL,
  OVERLAY_EXIT,
  OVERLAY_TRANSITION,
} from "../../lib/animation";

export interface PopoverProps {
  /** Alignment of the popover relative to the trigger */
  align?: "start" | "center" | "end";
  /** Popover content */
  children?: ReactNode;
  /** Additional CSS class names for the content */
  className?: string;
  /** Callback when the open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Controlled open state */
  open?: boolean;
  /** Preferred side of the trigger */
  side?: "top" | "right" | "bottom" | "left";
  /** Distance in px from the trigger */
  sideOffset?: number;
  /** Trigger element that opens the popover */
  trigger?: ReactNode;
}

export interface PopoverContentProps {
  /** Alignment of the popover relative to the trigger */
  align?: "start" | "center" | "end";
  /** Popover content */
  children?: ReactNode;
  /** Additional CSS class names */
  className?: string;
  /** Preferred side of the trigger */
  side?: "top" | "right" | "bottom" | "left";
  /** Distance in px from the trigger */
  sideOffset?: number;
}

const POPUP_CLASS =
  "w-72 origin-[var(--transform-origin,center)] rounded-(--sui-panel-radius) border overlay-surface bg-popover p-4 text-popover-foreground outline-none";

const overlayMotion = (shouldReduceMotion: boolean | null) => ({
  animate: shouldReduceMotion
    ? { opacity: 1 }
    : { opacity: OVERLAY_ENTER.opacity, scale: OVERLAY_ENTER.scale },
  exit: shouldReduceMotion
    ? { opacity: 0, transition: { duration: 0 } }
    : {
        opacity: OVERLAY_EXIT.opacity,
        scale: OVERLAY_EXIT.scale,
        transition: { duration: 0.15 },
      },
  initial: shouldReduceMotion
    ? { opacity: 1 }
    : {
        opacity: OVERLAY_ENTER_INITIAL.opacity,
        scale: OVERLAY_ENTER_INITIAL.scale,
      },
  transition: shouldReduceMotion ? { duration: 0 } : OVERLAY_TRANSITION,
});

type TriggerComponent = (props: {
  children?: ReactNode;
  render?: ReactElement;
}) => ReactElement | null;

const renderTrigger = (Trigger: TriggerComponent, trigger: ReactNode) => {
  if (!trigger) {
    return null;
  }
  if (isValidElement(trigger)) {
    const element = trigger as ReactElement;
    return <Trigger render={element} />;
  }
  return <Trigger>{trigger}</Trigger>;
};

export const PopoverTrigger = PopoverPrimitiveTrigger;
export const PopoverClose = (
  props: ComponentProps<typeof PopoverPrimitiveClose>,
) => <PopoverPrimitiveClose {...props} />;

export const PopoverRoot = ({
  ...props
}: ComponentProps<typeof PopoverPrimitiveRoot>) => (
  <PopoverPrimitiveRoot data-slot="popover" {...props} />
);

/**
 * Anchored popover content — Portal + Positioner + animated Popup.
 */
export const PopoverContent = ({
  className,
  side = "bottom",
  align = "center",
  sideOffset = 4,
  children,
}: PopoverContentProps) => {
  const shouldReduceMotion = useReducedMotion();
  const motionProps = overlayMotion(shouldReduceMotion);

  return (
    <PopoverPrimitivePopup
      side={side}
      sideOffset={sideOffset}
      align={align}
      className={cn(POPUP_CLASS, className)}
      data-slot="popover-content"
      render={
        <motion.div
          animate={motionProps.animate}
          initial={motionProps.initial}
          transition={motionProps.transition}
        />
      }
    >
      {children}
    </PopoverPrimitivePopup>
  );
};

/**
 * SmoothUI Popover — UI SDK edition.
 * Convenience API with trigger + content; compounds available for advanced use.
 */
export default function Popover({
  open,
  onOpenChange,
  trigger,
  children,
  className,
  side = "bottom",
  align = "center",
  sideOffset = 4,
}: PopoverProps) {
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
    <PopoverPrimitiveRoot onOpenChange={handleOpenChange} open={isOpen}>
      {renderTrigger(PopoverPrimitiveTrigger, trigger)}
      <PopoverContent
        align={align}
        className={className}
        side={side}
        sideOffset={sideOffset}
      >
        {children}
      </PopoverContent>
    </PopoverPrimitiveRoot>
  );
}
