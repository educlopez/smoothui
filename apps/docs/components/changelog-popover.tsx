"use client";

import { CHANGELOG, formatChangelogVersion } from "@docs/lib/changelog-data";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "fumadocs-ui/components/ui/popover";
import Link from "next/link";
import { useEffect, useState } from "react";

// Tracks the newest changelog entry the user has seen, so the bell trigger
// can show an unread dot without a hydration mismatch (state starts empty
// and is only populated client-side in an effect).
const SEEN_STORAGE_KEY = "smoothui-changelog-seen";

const getNewestChangelogDate = () => CHANGELOG[0]?.date;

function useChangelogUnread() {
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    const newestDate = getNewestChangelogDate();
    if (!newestDate || typeof window === "undefined") {
      return;
    }
    try {
      const seen = window.localStorage.getItem(SEEN_STORAGE_KEY);
      const newestTime = Date.parse(newestDate);
      const seenTime = seen ? Date.parse(seen) : 0;
      if (Number.isNaN(newestTime)) {
        return;
      }
      setHasUnread(!seenTime || newestTime > seenTime);
    } catch {
      // localStorage unavailable (privacy mode, etc.) — skip the indicator.
    }
  }, []);

  const markAsSeen = () => {
    const newestDate = getNewestChangelogDate();
    if (!(newestDate && typeof window !== "undefined")) {
      return;
    }
    try {
      window.localStorage.setItem(SEEN_STORAGE_KEY, newestDate);
    } catch {
      // Ignore write failures — worst case the dot reappears next visit.
    }
    setHasUnread(false);
  };

  return { hasUnread, markAsSeen };
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      viewBox="0 0 20 20"
      width="18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M16.875 13.5367C16.875 13.9997 16.4997 14.375 16.0368 14.375H3.96327C3.50031 14.375 3.125 13.9997 3.125 13.5367C3.125 13.4031 3.15696 13.2713 3.21822 13.1526L4.1665 11.3134C4.32966 10.997 4.42335 10.6494 4.44131 10.2938L4.58626 7.42413C4.7305 4.54901 7.11155 2.29166 10 2.29166C12.8884 2.29166 15.2695 4.54901 15.4137 7.42413L15.5587 10.2938C15.5767 10.6494 15.6703 10.997 15.8335 11.3134L16.7817 13.1526C16.843 13.2713 16.875 13.4031 16.875 13.5367Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path
        d="M13.3332 14.375C13.3332 16.2159 11.8408 17.7083 9.99984 17.7083C8.15889 17.7083 6.6665 16.2159 6.6665 14.375"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="-mt-0.5 ml-1 inline h-3 w-3 -translate-x-1 opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus:translate-x-0 group-focus:opacity-100"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChangelogPopover() {
  const { hasUnread, markAsSeen } = useChangelogUnread();

  return (
    <Popover
      onOpenChange={(open) => {
        if (open) {
          markAsSeen();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          aria-label="Changelog"
          className={buttonVariants({
            className: "relative text-fd-muted-foreground",
            color: "ghost",
            size: "icon-sm",
          })}
          type="button"
        >
          <BellIcon />
          {hasUnread ? (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-brand"
            />
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="What’s new"
        className="docs-float-panel overlay-surface portfolio-float-surface w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border-border p-[var(--portfolio-float-padding)] motion-reduce:animate-none"
        sideOffset={8}
      >
        <div className="flex items-center justify-between gap-2 border-border border-b px-2.5 py-1.5">
          <span className="font-semibold text-sm">What's new</span>
          <Link
            className="focus-ring state-transition inline-flex min-h-8 items-center rounded-sm px-2 text-muted-foreground text-xs outline-none hover:bg-accent hover:text-popover-foreground"
            href="/docs/guides/changelog"
          >
            View all →
          </Link>
        </div>
        <ul className="grid max-h-[min(25rem,60dvh)] gap-0.5 overflow-y-auto overscroll-contain pt-1">
          {CHANGELOG.map((entry) => {
            const versionLabel = formatChangelogVersion(entry.version);
            return (
              <li
                className="group state-transition relative rounded-sm px-2.5 py-2.5 focus-within:bg-accent hover:bg-accent"
                key={entry.id}
              >
                <div className="flex items-center gap-2">
                  {versionLabel !== entry.version && (
                    <span className="rounded-sm bg-background px-1.5 py-0.5 font-mono text-[11px] text-[var(--brand-ink)]">
                      {versionLabel}
                    </span>
                  )}
                  <span className="text-muted-foreground text-xs">
                    {entry.date}
                  </span>
                </div>
                <h3 className="mt-1.5 font-semibold text-sm leading-snug">
                  <Link
                    className="focus-ring rounded-sm outline-none"
                    href={entry.href}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 z-10"
                    />
                    {entry.title}
                    <ArrowIcon />
                  </Link>
                </h3>
                <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                  {entry.description}
                </p>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
