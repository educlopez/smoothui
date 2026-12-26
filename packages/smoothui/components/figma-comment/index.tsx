"use client";

import { Avatar } from "@repo/avatar";
import { cn } from "@repo/smoothui-utils";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useClickOutside } from "./use-click-outside";

const [DEFAULT_AUTHOR] = somePeople(1, 11);

const CLOSED_SIZE = 32;
const AVATAR_CLOSED_LEFT = 4;
const AVATAR_CLOSED_TOP = 4;
const AVATAR_OPEN_LEFT = 12;
const AVATAR_OPEN_TOP = 12;
const CONTENT_DELAY = 0.15;
const INITIAL_BLUR_PX = 6;
const EXIT_BLUR_PX = 3;
const CONTAINER_CLOSE_DELAY = 0.08;
const _BLUR_DURATION = 0.4;
const BLUR_EASE_X1 = 0.22;
const BLUR_EASE_Y1 = 1;
const BLUR_EASE_X2 = 0.36;
const BLUR_EASE_Y2 = 1;
const BLUR_EASE: [number, number, number, number] = [
  BLUR_EASE_X1,
  BLUR_EASE_Y1,
  BLUR_EASE_X2,
  BLUR_EASE_Y2,
];

export interface FigmaCommentProps {
  authorName?: string;
  avatarAlt?: string;
  avatarUrl?: string;
  className?: string;
  message?: string;
  onOpenChange?: (isOpen: boolean) => void;
  timestamp?: string;
  width?: number;
}

export default function FigmaComment({
  avatarUrl = getAvatarUrl(DEFAULT_AUTHOR.avatar),
  avatarAlt = DEFAULT_AUTHOR.name,
  className,
  authorName = DEFAULT_AUTHOR.name,
  timestamp = "Just now",
  message = "What happens if we adjust this to handle a light and dark mode? I'm not sure if we're ready to handle...",
  width = 180,
  onOpenChange,
}: FigmaCommentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const commentId = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(CLOSED_SIZE);
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const node = anchor.current;
    if (!(isOpen && node)) {
      return;
    }
    const fit = () => {
      const { left } = node.getBoundingClientRect();
      const space = document.documentElement.clientWidth - left - 12;
      setOffset(Math.max(12 - left, Math.min(0, space - width)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [isOpen, width]);

  // Close comment when clicking outside
  useClickOutside(containerRef, () => {
    if (isOpen) {
      setIsOpen(false);
    }
  });

  // Notify parent of open state changes
  useEffect(() => {
    onOpenChange?.(isOpen);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    const body = contentRef.current?.firstElementChild;
    if (!(body instanceof HTMLElement)) {
      return;
    }
    const measureHeight = () => {
      setContentHeight(body.scrollHeight);
    };
    measureHeight();
    const observer = new ResizeObserver(measureHeight);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div className={cn("relative", className)} ref={anchor}>
      <motion.div
        animate={{
          height: isOpen ? contentHeight : CLOSED_SIZE,
          width: isOpen ? width : CLOSED_SIZE,
          x: isOpen ? offset : 0,
        }}
        className="absolute bottom-0 left-0 pointer-coarse:min-h-(--sui-control) pointer-coarse:min-w-(--sui-control) max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl rounded-bl-none bg-card shadow-sm ring-1 ring-border ring-inset"
        ref={containerRef}
        initial={false}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : {
                damping: 45,
                delay: isOpen ? 0 : CONTAINER_CLOSE_DELAY,
                duration: 0.25,
                mass: 0.7,
                stiffness: 550,
                type: "spring" as const,
              }
        }
      >
        {/* Avatar - animates position */}
        <motion.button
          animate={{
            x: isOpen ? AVATAR_OPEN_LEFT - AVATAR_CLOSED_LEFT : 0,
            y: isOpen ? AVATAR_OPEN_TOP - AVATAR_CLOSED_TOP : 0,
          }}
          aria-controls={isOpen ? commentId : undefined}
          aria-expanded={isOpen}
          aria-label={`Comment by ${authorName}`}
          className={cn(
            "focus-ring absolute z-10 grid size-6 cursor-pointer place-items-center rounded-full outline-none pointer-coarse:after:absolute pointer-coarse:after:size-(--sui-control)",
            !isOpen && "pointer-coarse:m-1",
          )}
          initial={false}
          onClick={handleToggle}
          onKeyDown={(event) => {
            if (isOpen && event.key === "Escape") {
              event.stopPropagation();
              setIsOpen(false);
            }
          }}
          style={{ left: AVATAR_CLOSED_LEFT, top: AVATAR_CLOSED_TOP }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  damping: 25,
                  duration: 0.25,
                  stiffness: 300,
                  type: "spring" as const,
                }
          }
          type="button"
        >
          <Avatar
            alt={avatarAlt}
            className="size-6 overflow-hidden rounded-full ring-2 ring-card dark:ring-foreground"
            fallback={authorName.charAt(0)}
            src={avatarUrl}
          />
        </motion.button>

        {/* Content - always rendered but hidden when closed for measurement */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute max-w-[calc(100vw-24px)]"
          ref={contentRef}
          style={{
            left: 0,
            position: "absolute",
            top: "-9999px",
            width: `${width}px`,
          }}
        >
          <div className="flex flex-col items-start gap-0.5 py-3 pr-4 pl-11">
            {/* Attribution */}
            <div className="flex items-start gap-0.5">
              <p className="font-semibold text-[11px] text-foreground leading-4">
                {authorName}
              </p>
              <p className="font-medium text-[11px] text-muted-foreground leading-4">
                {timestamp}
              </p>
            </div>
            {/* Message */}
            <p className="text-left font-medium text-[11px] text-foreground leading-4">
              {message}
            </p>
          </div>
        </div>

        {/* Content - visible when open */}
        <AnimatePresence>
          {isOpen ? (
            <motion.div
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : {
                      filter: "blur(0px)",
                      opacity: 1,
                    }
              }
              className="absolute inset-0 flex max-w-[calc(100vw-24px)] flex-col items-start gap-0.5 py-3 pr-4 pl-11"
              id={commentId}
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      filter: `blur(${String(EXIT_BLUR_PX)}px)`,
                      opacity: 0,
                    }
              }
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : {
                      filter: `blur(${String(INITIAL_BLUR_PX)}px)`,
                      opacity: 0,
                    }
              }
              style={{
                width: `${width}px`,
              }}
              transition={
                (shouldReduceMotion
                  ? { duration: 0 }
                  : (isExiting: boolean) => ({
                      filter: {
                        delay: isExiting ? 0 : CONTENT_DELAY,
                        duration: 0.25,
                        ease: BLUR_EASE,
                      },
                      opacity: {
                        delay: isExiting ? 0 : CONTENT_DELAY,
                        duration: 0.25,
                        ease: BLUR_EASE,
                      },
                    })) as import("motion/react").Transition
              }
            >
              {/* Attribution */}
              <div className="flex items-start gap-0.5">
                <p className="font-semibold text-[11px] text-foreground leading-4">
                  {authorName}
                </p>
                <p className="font-medium text-[11px] text-muted-foreground leading-4">
                  {timestamp}
                </p>
              </div>
              {/* Message */}
              <p className="text-left font-medium text-[11px] text-foreground leading-4">
                {message}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
