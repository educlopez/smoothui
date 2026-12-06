"use client";

import { cn } from "@repo/smoothui-utils";
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  Calendar as CalendarPrimitive,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";

export type CalendarProps = Omit<
  ComponentProps<typeof CalendarPrimitive>,
  "className" | "children"
> & { className?: string };

const NAV_CLASS =
  "focus-ring grid size-10 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground disabled:opacity-50";

export default function Calendar({
  className,
  months = 1,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const offsets = Array.from({ length: months }, (_, offset) => offset);
  return (
    <CalendarPrimitive
      className={cn("w-fit p-3", className)}
      months={months}
      showOutsideDays={showOutsideDays}
      {...props}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <CalendarPrevious className={NAV_CLASS}>
          <ChevronLeft aria-hidden="true" className="size-4" />
        </CalendarPrevious>
        <CalendarHeading className="text-center font-medium text-sm" />
        <CalendarNext className={NAV_CLASS}>
          <ChevronRight aria-hidden="true" className="size-4" />
        </CalendarNext>
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        {offsets.map((offset) => (
          <CalendarGrid
            className="border-separate border-spacing-1 text-center text-sm"
            key={offset}
            offset={offset}
          >
            <CalendarWeekdays>
              {(index) => (
                <CalendarWeekday
                  className="font-normal text-muted-foreground text-xs"
                  index={index}
                />
              )}
            </CalendarWeekdays>
            <CalendarWeeks>
              {(cell) => (
                <CalendarDay
                  className="focus-ring size-9 rounded-md outline-none hover:bg-muted aria-disabled:opacity-50 aria-selected:bg-primary aria-selected:text-primary-foreground data-today:font-semibold data-outside:text-muted-foreground/60"
                  value={cell.date}
                />
              )}
            </CalendarWeeks>
          </CalendarGrid>
        ))}
      </div>
    </CalendarPrimitive>
  );
}
