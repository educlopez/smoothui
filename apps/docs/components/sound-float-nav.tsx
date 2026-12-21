"use client";

import { Cover } from "@docs/components/landing/sound-cover";
import { useSoundToggle } from "@docs/components/sound-provider";
import { bankDetails, soundBanks } from "@docs/lib/sound-collections";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import Switch from "@repo/smoothui/components/switch";
import { IconCheckFill24, IconChevronDownFill24 } from "nucleo-core-fill-24";
import type { FloatPanelTrigger } from "./float-nav";

export function useSoundFloatNav({
  onToggle,
  open,
  panelId,
}: FloatPanelTrigger) {
  const { collection, enabled, setCollection, setEnabled, suppressed } =
    useSoundToggle();
  const play = useInterfaceSound();

  if (suppressed) {
    return { content: null, trigger: null };
  }

  return {
    content: (
      <div className="w-[min(14rem,calc(100vw-3rem))] p-1">
        <div className="flex min-h-11 items-center justify-between gap-3 border-border border-b px-2 pb-2">
          <span className="font-medium text-sm">Interface sounds</span>
          <Switch
            aria-label="Interface sounds"
            checked={enabled}
            className="relative before:absolute before:-inset-2.5 before:content-['']"
            data-sui-sound="off"
            onCheckedChange={(next) => {
              setEnabled(next);
              if (next) {
                play("toggle-on", { preview: true });
              }
            }}
          />
        </div>
        <fieldset className="mt-2 grid gap-0.5">
          <legend className="px-2 pt-1 pb-1.5 font-medium text-muted-foreground text-xs">
            Collection
          </legend>
          {soundBanks.map((key) => (
            <button
              aria-pressed={collection === key}
              className="focus-ring state-transition flex min-h-10 items-center gap-2 rounded-md px-2 text-left text-sm outline-none hover:bg-accent aria-pressed:bg-accent"
              data-sui-sound="select"
              key={key}
              onClick={() => setCollection(key)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="relative size-7 shrink-0 overflow-hidden rounded-sm"
              >
                <Cover bank={key} />
              </span>
              <span className="min-w-0 flex-1 truncate">
                {bankDetails[key].name}
              </span>
              <IconCheckFill24
                aria-hidden="true"
                className={cn(
                  "size-3.5 shrink-0",
                  collection !== key && "invisible",
                )}
              />
            </button>
          ))}
        </fieldset>
      </div>
    ),
    trigger: (
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label={`Sound settings: ${bankDetails[collection].name}${enabled ? "" : " (muted)"}`}
        className="float-trigger"
        onClick={onToggle}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path
            d="M11 5 6 9H3v6h3l5 4V5Z"
            fill="currentColor"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <path
            d={
              enabled
                ? "M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"
                : "m16 9 5 6m0-6-5 6"
            }
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
        <span aria-hidden="true" className="hidden sm:inline">
          Sound
        </span>
        <IconChevronDownFill24
          aria-hidden="true"
          className="hidden size-3 sm:block"
        />
      </button>
    ),
  };
}
