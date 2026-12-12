"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { DURATION_INSTANT, SPRING_DEFAULT } from "@repo/smoothui/lib/animation";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import {
  IconArrowUpRightFill24,
  IconMagnifierFill24,
  IconXmarkFill24,
} from "nucleo-core-fill-24";
import { useCallback, useEffect, useRef, useState } from "react";
import { CategoryPicker } from "./category-picker";

export interface FilterBarProps {
  activeCategory: string | null;
  categories: string[];
  counts?: Map<string, number>;
  onCategoryChange: (category: string | null) => void;
  onSearchChange: (query: string) => void;
  searchQuery: string;
}

const DEBOUNCE_MS = 200;

export const FilterBar = ({
  counts,
  categories,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
}: FilterBarProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const submitSearch = useRef(onSearchChange);
  useEffect(() => {
    submitSearch.current = onSearchChange;
  }, [onSearchChange]);

  // Sync external searchQuery changes back to local state
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const handleSearchInput = useCallback((value: string) => {
    setLocalSearch(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      submitSearch.current(value);
    }, DEBOUNCE_MS);
  }, []);

  // Cleanup debounce on unmount
  useEffect(
    () => () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    },
    []
  );

  const clearSearch = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setLocalSearch("");
    onSearchChange("");
    inputRef.current?.focus();
  }, [onSearchChange]);

  const allCategories = [
    { label: "All", value: null },
    ...categories.map((c) => ({ label: c, value: c })),
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Search input */}
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <IconMagnifierFill24 className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search components"
            className={cn(
              "h-10 w-full rounded-lg border border-border bg-background pr-10 pl-10 text-base text-foreground md:text-sm",
              "placeholder:text-muted-foreground",
              "focus-ring outline-none",
              "transition-colors"
            )}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder="Search components..."
            ref={inputRef}
            type="text"
            value={localSearch}
          />
          {localSearch ? (
            <button
              aria-label="Clear search"
              className="focus-ring absolute top-1/2 right-0 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground"
              onClick={clearSearch}
              type="button"
            >
              <IconXmarkFill24 className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {counts !== undefined && (
          <Link
            href="/docs/libraries"
            className="focus-ring state-transition inline-flex min-h-10 items-center gap-1 rounded-lg px-2 font-medium text-sm outline-none hover:bg-muted"
          >
            Examples
            <IconArrowUpRightFill24 size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
      {counts ? (
        <CategoryPicker
          active={activeCategory}
          categories={categories}
          counts={counts}
          onChange={onCategoryChange}
        />
      ) : (
        <fieldset
          aria-label="Filter by category"
          className="flex flex-wrap gap-2"
        >
          {allCategories.map(({ label, value }) => {
            const isActive = activeCategory === value;

            return (
              <motion.button
                aria-pressed={isActive}
                className={cn(
                  "focus-ring state-transition relative min-h-10 cursor-pointer rounded-full border px-3 py-1.5 font-medium text-sm outline-none",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
                key={label}
                onClick={() => onCategoryChange(value)}
                transition={
                  shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT
                }
                type="button"
                whileTap={{ scale: shouldReduceMotion ? 1 : 0.95 }}
              >
                {label}
              </motion.button>
            );
          })}
        </fieldset>
      )}
    </div>
  );
};
