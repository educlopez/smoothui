"use client";

import { cn } from "@repo/smoothui-utils";
import { ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { SPRING_DEFAULT } from "../../lib/animation";

/** A single breadcrumb item definition. */
export interface BreadcrumbItemProps {
  /** URL the breadcrumb links to. Omit for the current (last) page. */
  href?: string;
  /** Display label for the breadcrumb item. */
  label: ReactNode;
}

export interface BreadcrumbProps {
  /** Distinguish different paths when the page contains more than one trail. */
  "aria-label"?: string;
  /** Additional CSS classes for the nav element. */
  className?: string;
  /** Ordered list of breadcrumb items. The last item is treated as the current page. */
  items: BreadcrumbItemProps[];
  /** Custom separator element. Defaults to a chevron icon. */
  separator?: ReactNode;
}

const staggerDelay = 0.04;

export default function Breadcrumb({
  "aria-label": ariaLabel = "Breadcrumb",
  items,
  separator,
  className,
}: BreadcrumbProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <nav aria-label={ariaLabel} className={cn("inline-flex", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-sm sm:gap-2.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <motion.li
              animate={{ opacity: 1, transform: "translateX(0px)" }}
              className="motion-reduce:transform-none! inline-flex items-center gap-1.5 motion-reduce:opacity-100!"
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, transform: "translateX(-4px)" }
              }
              key={
                typeof item.label === "string"
                  ? item.label
                  : `breadcrumb-${String(index)}`
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : {
                      ...SPRING_DEFAULT,
                      delay: index * staggerDelay,
                    }
              }
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="mr-1.5 [&>svg]:size-3.5"
                  role="presentation"
                >
                  {separator ?? <ChevronRight className="size-3.5" />}
                </span>
              )}
              {(() => {
                if (isLast) {
                  return (
                    <span
                      aria-current="page"
                      className="font-normal text-foreground"
                    >
                      {item.label}
                    </span>
                  );
                }
                if (item.href) {
                  return (
                    <a
                      className="focus-ring state-transition rounded-sm outline-none hover:text-foreground"
                      href={item.href}
                    >
                      {item.label}
                    </a>
                  );
                }
                return (
                  <span className="text-muted-foreground">{item.label}</span>
                );
              })()}
            </motion.li>
          );
        })}
      </ol>
    </nav>
  );
}
