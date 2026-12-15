"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface ContributionData {
  count: number;
  date: string;
  level: number;
}

export interface ContributionGraphProps {
  className?: string;
  data?: ContributionData[];
  showLegend?: boolean;
  showTooltips?: boolean;
  year?: number;
}

const MS_PER_DAY = 86_400_000;
const DAYS_IN_WEEK = 7;
const JANUARY_MONTH = 0;
const DECEMBER_MONTH = 11;
const SUNDAY_DAY = 0;
const MIN_WEEKS_FOR_DECEMBER_HEADER = 2;
const TOOLTIP_WIDTH = 224;
const TOOLTIP_GAP = 8;
const TOOLTIP_HEIGHT = 68;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Contribution level colors (similar to GitHub's)
const CONTRIBUTION_COLORS = [
  "bg-primary", // Level 0 - No contributions
  "bg-brand/25", // Level 1
  "bg-brand/50", // Level 2
  "bg-brand/75", // Level 3
  "bg-brand", // Level 4 - Max
];

const LEVEL_0 = 0;
const LEVEL_1 = 1;
const LEVEL_2 = 2;
const LEVEL_3 = 3;
const LEVEL_4 = 4;
const CONTRIBUTION_LEVELS = [LEVEL_0, LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];
const DAY_1 = 1;
const DAY_31 = 31;
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  weekday: "long",
  year: "numeric",
});

const firstCalendarSunday = (year: number) => {
  const day = new Date(Date.UTC(year, JANUARY_MONTH, DAY_1));
  day.setUTCDate(day.getUTCDate() - day.getUTCDay());
  return day;
};

const weeksInYear = (year: number, first: Date) =>
  Math.ceil(
    (Date.UTC(year + 1, JANUARY_MONTH, DAY_1) - first.getTime()) /
      (MS_PER_DAY * DAYS_IN_WEEK)
  );

// Helper function to check if date is in valid range
const isDateInValidRange = (
  currentDate: Date,
  startDate: Date,
  endDate: Date,
  targetYear: number
) => {
  const isInRange = currentDate >= startDate && currentDate <= endDate;
  const isPreviousYearDecember =
    currentDate.getUTCFullYear() === targetYear - 1 &&
    currentDate.getUTCMonth() === DECEMBER_MONTH;
  const isNextYearJanuary =
    currentDate.getUTCFullYear() === targetYear + 1 &&
    currentDate.getUTCMonth() === JANUARY_MONTH;
  return isInRange || isPreviousYearDecember || isNextYearJanuary;
};

// Helper function to create day data
const createDayData = (
  currentDate: Date,
  contributionData: ContributionData[]
): ContributionData => {
  const [dateString] = currentDate.toISOString().split("T");
  const existingData = contributionData.find((d) => d.date === dateString);
  return {
    count: existingData?.count ?? LEVEL_0,
    date: dateString,
    level: existingData?.level ?? LEVEL_0,
  };
};

// Helper function to check if month should be shown
interface MonthHeaderCheck {
  currentMonth: number;
  currentYear: number;
  startDateDay: number;
  targetYear: number;
  weekCount: number;
}
const shouldShowMonthHeader = ({
  currentYear,
  targetYear,
  currentMonth,
  startDateDay,
  weekCount,
}: MonthHeaderCheck) =>
  currentYear === targetYear ||
  (currentYear === targetYear - 1 &&
    currentMonth === DECEMBER_MONTH &&
    startDateDay !== SUNDAY_DAY &&
    weekCount >= MIN_WEEKS_FOR_DECEMBER_HEADER);

// Helper function to calculate month headers
const calculateMonthHeaders = (targetYear: number) => {
  const headers: { month: string; colspan: number; startWeek: number }[] = [];
  const startDate = new Date(Date.UTC(targetYear, JANUARY_MONTH, DAY_1));
  const firstSunday = firstCalendarSunday(targetYear);
  const weeks = weeksInYear(targetYear, firstSunday);

  let currentMonth = -1;
  let currentYear = -1;
  let monthStartWeek = 0;
  let weekCount = 0;

  for (let weekNumber = 0; weekNumber < weeks; weekNumber++) {
    const weekDate = new Date(firstSunday);
    weekDate.setUTCDate(firstSunday.getUTCDate() + weekNumber * DAYS_IN_WEEK);

    const monthKey = weekDate.getUTCMonth();
    const yearKey = weekDate.getUTCFullYear();

    if (monthKey !== currentMonth || yearKey !== currentYear) {
      if (
        currentMonth !== -1 &&
        shouldShowMonthHeader({
          currentMonth,
          currentYear,
          startDateDay: startDate.getUTCDay(),
          targetYear,
          weekCount,
        })
      ) {
        headers.push({
          colspan: weekCount,
          month: MONTHS[currentMonth],
          startWeek: monthStartWeek,
        });
      }
      currentMonth = monthKey;
      currentYear = yearKey;
      monthStartWeek = weekNumber;
      weekCount = 1;
    } else {
      weekCount++;
    }
  }

  // Add the last month
  if (
    currentMonth !== -1 &&
    shouldShowMonthHeader({
      currentMonth,
      currentYear,
      startDateDay: startDate.getUTCDay(),
      targetYear,
      weekCount,
    })
  ) {
    headers.push({
      colspan: weekCount,
      month: MONTHS[currentMonth],
      startWeek: monthStartWeek,
    });
  }

  return headers;
};

export function ContributionGraph({
  data = [],
  year = new Date().getFullYear(),
  className = "",
  showLegend = true,
  showTooltips = true,
}: ContributionGraphProps) {
  const [hoveredDay, setHoveredDay] = useState<ContributionData | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [focusedDate, setFocusedDate] = useState("");
  const table = useRef<HTMLTableElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Generate all days for the year
  const yearData = useMemo(() => {
    const startDate = new Date(Date.UTC(year, JANUARY_MONTH, DAY_1));
    const endDate = new Date(Date.UTC(year, DECEMBER_MONTH, DAY_31));
    const days: ContributionData[] = [];

    // Start from the Sunday of the first week that contains January 1st
    // This ensures December gets proper weeks before January
    const firstSunday = firstCalendarSunday(year);
    const weeks = weeksInYear(year, firstSunday);
    for (let weekNum = 0; weekNum < weeks; weekNum++) {
      for (let day = 0; day < DAYS_IN_WEEK; day++) {
        const currentDate = new Date(firstSunday);
        currentDate.setUTCDate(
          firstSunday.getUTCDate() + weekNum * DAYS_IN_WEEK + day
        );

        if (isDateInValidRange(currentDate, startDate, endDate, year)) {
          days.push(createDayData(currentDate, data));
        } else {
          // Add empty day for alignment
          days.push({
            count: LEVEL_0,
            date: "",
            level: LEVEL_0,
          });
        }
      }
    }

    return days;
  }, [data, year]);

  // Calculate month headers with colspan
  const monthHeaders = useMemo(() => calculateMonthHeaders(year), [year]);
  const weeks = yearData.length / DAYS_IN_WEEK;
  const firstDate = `${year}-01-01`;
  const lastDate = `${year}-12-31`;
  const leadingWeeks = monthHeaders[0]?.startWeek ?? 0;
  const activeDate = yearData.some(({ date }) => date && date === focusedDate)
    ? focusedDate
    : firstDate;

  const revealDay = (day: ContributionData, anchor: HTMLButtonElement) => {
    const bounds = anchor.getBoundingClientRect();
    setHoveredDay(day);
    setTooltipPosition({
      x: Math.max(
        TOOLTIP_GAP,
        Math.min(bounds.left, window.innerWidth - TOOLTIP_WIDTH - TOOLTIP_GAP)
      ),
      y:
        bounds.top >= TOOLTIP_HEIGHT + TOOLTIP_GAP
          ? bounds.top - TOOLTIP_HEIGHT
          : bounds.bottom + TOOLTIP_GAP,
    });
  };

  const handleDateKey = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === "Escape") {
      setHoveredDay(null);
      return;
    }
    let next = index;
    switch (event.key) {
      case "ArrowLeft":
        next -= DAYS_IN_WEEK;
        break;
      case "ArrowRight":
        next += DAYS_IN_WEEK;
        break;
      case "ArrowUp":
        next -= index % DAYS_IN_WEEK === 0 ? 0 : 1;
        break;
      case "ArrowDown":
        next += index % DAYS_IN_WEEK === DAYS_IN_WEEK - 1 ? 0 : 1;
        break;
      case "Home":
        next = yearData.findIndex(({ date }) => date === firstDate);
        break;
      case "End":
        next = yearData.findIndex(({ date }) => date === lastDate);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next === index || !yearData[next]?.date) {
      return;
    }
    const button = table.current?.querySelector<HTMLButtonElement>(
      `[data-day-index="${next}"]`
    );
    button?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    button?.focus({ preventScroll: true });
  };

  const tooltipOpen = Boolean(hoveredDay && showTooltips);
  useEffect(() => {
    if (!tooltipOpen) {
      return;
    }
    const dismissOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !graph.current?.contains(event.target)
      ) {
        setHoveredDay(null);
      }
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [tooltipOpen]);

  const getContributionText = (count: number) => {
    if (count === LEVEL_0) {
      return "No contributions";
    }
    if (count === LEVEL_1) {
      return "1 contribution";
    }
    return `${count} contributions`;
  };

  return (
    <div className={cn("contribution-graph", className)} ref={graph}>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1 text-xs" ref={table}>
          <caption className="sr-only">Contribution Graph for {year}</caption>

          {/* Month Headers */}
          <thead>
            <tr className="h-3">
              <td className="w-7 min-w-7" />
              {leadingWeeks > 0 && <td colSpan={leadingWeeks} />}
              {monthHeaders.map((header) => (
                <th
                  className="relative text-left font-normal text-foreground"
                  colSpan={header.colspan}
                  key={`${header.month}-${header.startWeek}`}
                  scope="colgroup"
                >
                  <span className="absolute top-0 left-1">{header.month}</span>
                </th>
              ))}
            </tr>
          </thead>

          {/* Day Grid */}
          <tbody>
            {Array.from({ length: DAYS_IN_WEEK }, (_, dayIndex) => (
              <tr className="h-2.5" key={DAYS[dayIndex]}>
                {/* Day Labels */}
                <th
                  className="relative w-7 min-w-7 text-left font-normal text-foreground"
                  scope="row"
                >
                  {dayIndex % 2 === 0 && (
                    <span className="absolute -bottom-0.5 left-0 text-xs">
                      {DAYS[dayIndex]}
                    </span>
                  )}
                  {dayIndex % 2 !== 0 && (
                    <span className="sr-only">{DAYS[dayIndex]}</span>
                  )}
                </th>

                {/* Day Cells */}
                {Array.from({ length: weeks }, (_week, weekIndex) => {
                  const position = weekIndex * DAYS_IN_WEEK + dayIndex;
                  const dayData = yearData[position];
                  const cellKey = `${dayData?.date ?? "empty"}-${weekIndex}-${dayIndex}`;
                  if (!dayData?.date) {
                    return (
                      <td className="h-2.5 w-2.5 p-0" key={cellKey}>
                        <div className="h-2.5 w-2.5" />
                      </td>
                    );
                  }

                  const label = `${DATE_FORMAT.format(new Date(dayData.date))}: ${getContributionText(dayData.count)}`;
                  const cell = cn(
                    "block size-2.5 rounded-sm",
                    CONTRIBUTION_COLORS[dayData.level]
                  );
                  return (
                    <td className="size-2.5 p-0" key={cellKey}>
                      {showTooltips ? (
                        <button
                          aria-label={label}
                          className={cn(
                            cell,
                            "focus-ring cursor-pointer outline-none hover:ring-2 hover:ring-background"
                          )}
                          data-day-index={position}
                          onBlur={() => setHoveredDay(null)}
                          onClick={(event) =>
                            revealDay(dayData, event.currentTarget)
                          }
                          onFocus={(event) => {
                            setFocusedDate(dayData.date);
                            revealDay(dayData, event.currentTarget);
                          }}
                          onKeyDown={(event) => handleDateKey(event, position)}
                          onPointerEnter={(event) => {
                            if (event.pointerType === "mouse") {
                              revealDay(dayData, event.currentTarget);
                            }
                          }}
                          onPointerLeave={(event) => {
                            if (
                              document.activeElement !== event.currentTarget
                            ) {
                              setHoveredDay(null);
                            }
                          }}
                          tabIndex={activeDate === dayData.date ? 0 : -1}
                          type="button"
                        />
                      ) : (
                        <span className={cell}>
                          <span className="sr-only">{label}</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tooltip */}
      {showTooltips && hoveredDay ? (
        <motion.div
          animate={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
          }
          aria-hidden="true"
          className="overlay-surface pointer-events-none fixed z-50 max-w-[min(14rem,calc(100vw-1rem))] rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground text-sm"
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, scale: 0.8 }
          }
          initial={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }
          }
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
          }}
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.2 }}
        >
          <div className="font-semibold">
            {getContributionText(hoveredDay.count)}
          </div>
          <div className="text-muted-foreground">
            {DATE_FORMAT.format(new Date(hoveredDay.date))}
          </div>
        </motion.div>
      ) : null}

      {/* Legend */}
      {showLegend ? (
        <div className="mt-4 flex items-center justify-between text-foreground/70 text-xs">
          <span>Less</span>
          <div className="flex items-center gap-1">
            {CONTRIBUTION_LEVELS.map((level) => (
              <div
                className={cn("h-3 w-3 rounded-sm", CONTRIBUTION_COLORS[level])}
                key={level}
              />
            ))}
          </div>
          <span>More</span>
        </div>
      ) : null}
    </div>
  );
}

export default ContributionGraph;
