"use client";

import { cn } from "@repo/smoothui-utils";
import {
  DrawerHandle,
  DrawerBackdrop as DrawerPrimitiveBackdrop,
  DrawerClose as DrawerPrimitiveClose,
  DrawerDescription as DrawerPrimitiveDescription,
  DrawerContent as DrawerPrimitivePopup,
  Drawer as DrawerPrimitiveRoot,
  DrawerTitle as DrawerPrimitiveTitle,
  DrawerTrigger as DrawerPrimitiveTrigger,
} from "@ui-sdk/react/drawer";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useState,
} from "react";

/* ------------------------------------------------------------------ */
/*  Animation constants                                                */
/* ------------------------------------------------------------------ */

const STAGGER_BASE_DELAY = 0.08;
const STAGGER_CHILD_DELAY = 0.04;

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type DrawerSide = "top" | "right" | "bottom" | "left";

export interface DrawerProps {
  /** Drawer content */
  children?: ReactNode;
  /** Additional CSS class names */
  className?: string;
  /** Initial open state when uncontrolled */
  defaultOpen?: boolean;
  /** Description displayed below the title */
  description?: string;
  /** Footer content */
  footer?: ReactNode;
  /** Callback when the open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Whether the drawer is open (controlled). Omit for uncontrolled use. */
  open?: boolean;
  /** The side from which the drawer opens */
  side?: DrawerSide;
  /** Title displayed in the drawer header */
  title?: string;
  /** Trigger element that opens the drawer */
  trigger?: ReactNode;
}

/* ------------------------------------------------------------------ */
/*  Thin Base UI wrappers                                              */
/* ------------------------------------------------------------------ */

const DrawerRoot = DrawerPrimitiveRoot;

const DrawerTrigger = ({
  ...props
}: ComponentProps<typeof DrawerPrimitiveTrigger>) => (
  <DrawerPrimitiveTrigger data-slot="drawer-trigger" {...props} />
);

const DrawerClose = ({
  ...props
}: ComponentProps<typeof DrawerPrimitiveClose>) => (
  <DrawerPrimitiveClose data-slot="drawer-close" {...props} />
);

const DrawerOverlay = ({
  className,
  ...props
}: ComponentProps<typeof DrawerPrimitiveBackdrop>) => (
  <DrawerPrimitiveBackdrop
    className={cn(
      "fixed inset-0 z-50 bg-black/50 opacity-[var(--drawer-dim,1)] transition-opacity duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0",
      className
    )}
    data-slot="drawer-overlay"
    {...props}
  />
);

const DrawerContent = ({
  className,
  children,
  side = "bottom",
  ...props
}: ComponentProps<typeof DrawerPrimitivePopup> & { side?: DrawerSide }) => (
  <>
    <DrawerOverlay />
    <DrawerPrimitivePopup
      className={cn(
        "z-50 flex max-h-[85dvh] flex-col overflow-y-auto overscroll-contain rounded-lg border border-border bg-background outline-none",
        side === "left" || side === "right"
          ? "h-full max-h-none w-sm max-w-[90vw]"
          : "w-full",
        className
      )}
      data-slot="drawer-content"
      {...props}
    >
      {(state) => (
        <>
          {side === "bottom" ? (
            <DrawerHandle className="mx-auto mt-4 h-10 w-24 shrink-0 rounded-full bg-muted" />
          ) : null}
          {typeof children === "function"
            ? children(state)
            : (children ?? null)}
        </>
      )}
    </DrawerPrimitivePopup>
  </>
);

const DrawerHeader = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "flex flex-col gap-0.5 p-4 md:gap-1.5 md:text-left",
      className
    )}
    data-slot="drawer-header"
    {...props}
  />
);

const DrawerFooter = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn("mt-auto flex flex-col gap-2 p-4", className)}
    data-slot="drawer-footer"
    {...props}
  />
);

const DrawerTitle = ({
  className,
  ...props
}: ComponentProps<typeof DrawerPrimitiveTitle>) => (
  <DrawerPrimitiveTitle
    className={cn("font-semibold text-foreground", className)}
    data-slot="drawer-title"
    {...props}
  />
);

const DrawerDescription = ({
  className,
  ...props
}: ComponentProps<typeof DrawerPrimitiveDescription>) => (
  <DrawerPrimitiveDescription
    className={cn("text-muted-foreground text-sm", className)}
    data-slot="drawer-description"
    {...props}
  />
);

/* ------------------------------------------------------------------ */
/*  Stagger child                                                      */
/* ------------------------------------------------------------------ */

const StaggerChild = ({
  children,
  index,
  shouldReduceMotion,
}: {
  children: ReactNode;
  index: number;
  shouldReduceMotion: boolean | null;
}) => (
  <motion.div
    animate={
      shouldReduceMotion
        ? { opacity: 1 }
        : { opacity: 1, transform: "translateY(0px)" }
    }
    initial={
      shouldReduceMotion
        ? { opacity: 1 }
        : { opacity: 0, transform: "translateY(6px)" }
    }
    transition={
      shouldReduceMotion
        ? { duration: 0 }
        : {
            bounce: 0,
            delay: STAGGER_BASE_DELAY + index * STAGGER_CHILD_DELAY,
            duration: 0.25,
            type: "spring" as const,
          }
    }
  >
    {children}
  </motion.div>
);

/* ------------------------------------------------------------------ */
/*  Trigger helper                                                     */
/* ------------------------------------------------------------------ */

const renderTrigger = (trigger: ReactNode) => {
  if (!trigger) {
    return null;
  }
  if (isValidElement(trigger)) {
    const element = trigger as ReactElement;
    return <DrawerTrigger render={element} />;
  }
  return <DrawerTrigger>{trigger}</DrawerTrigger>;
};

/* ------------------------------------------------------------------ */
/*  Drawer                                                             */
/* ------------------------------------------------------------------ */

export default function Drawer({
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  side = "bottom",
  title,
  description,
  className,
  children,
  trigger,
  footer,
}: DrawerProps) {
  const shouldReduceMotion = useReducedMotion();
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : internalOpen;
  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  return (
    <DrawerRoot onOpenChange={handleOpenChange} open={open} side={side}>
      {renderTrigger(trigger)}

      {
        <DrawerContent className={className} side={side}>
          <AnimatePresence>
            {open ? (
              <motion.div
                animate={{ opacity: 1 }}
                className="flex min-h-0 flex-1 flex-col"
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
                      }
                }
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                key="drawer-body"
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
                }
              >
                {title || description ? (
                  <StaggerChild
                    index={0}
                    shouldReduceMotion={shouldReduceMotion}
                  >
                    <DrawerHeader>
                      {title ? <DrawerTitle>{title}</DrawerTitle> : null}
                      {description ? (
                        <DrawerDescription>{description}</DrawerDescription>
                      ) : null}
                    </DrawerHeader>
                  </StaggerChild>
                ) : null}

                {children ? (
                  <StaggerChild
                    index={title || description ? 1 : 0}
                    shouldReduceMotion={shouldReduceMotion}
                  >
                    <div className="px-4">{children}</div>
                  </StaggerChild>
                ) : null}

                {footer ? (
                  <StaggerChild
                    index={(title || description ? 1 : 0) + (children ? 1 : 0)}
                    shouldReduceMotion={shouldReduceMotion}
                  >
                    <DrawerFooter>{footer}</DrawerFooter>
                  </StaggerChild>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </DrawerContent>
      }
    </DrawerRoot>
  );
}

/* ------------------------------------------------------------------ */
/*  Re-exports                                                         */
/* ------------------------------------------------------------------ */

export {
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
};
