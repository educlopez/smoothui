"use client";

import {
  PackageManagerIcon,
  packageManagers,
} from "@docs/components/package-manager-icons";
import { usePackageManager } from "@docs/hooks/use-package-manager";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { Check, ChevronDown } from "lucide-react";
import type { FloatPanelTrigger } from "./float-nav";

export function usePmFloatNav({
  open,
  panelId,
  onToggle,
  onSelect,
}: FloatPanelTrigger & { onSelect: () => void }) {
  const [activePm, setActivePm] = usePackageManager();

  return {
    content: (
      <fieldset className="grid grid-cols-2 gap-1 p-0.5">
        <legend className="sr-only">Choose a package manager</legend>
        {packageManagers.map((id) => (
          <button
            aria-pressed={id === activePm}
            className="focus-ring state-transition flex min-h-10 min-w-[5.5rem] cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm outline-none hover:bg-accent aria-pressed:bg-accent"
            key={id}
            onClick={() => {
              setActivePm(id);
              onSelect();
            }}
            type="button"
          >
            <PackageManagerIcon id={id} />
            {id}
            <Check
              aria-hidden="true"
              className={cn(
                "ml-auto size-3 shrink-0",
                id !== activePm && "invisible"
              )}
            />
          </button>
        ))}
      </fieldset>
    ),
    trigger: (
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label={`Package manager: ${activePm}`}
        className="float-trigger"
        onClick={onToggle}
        type="button"
      >
        <PackageManagerIcon id={activePm} />
        <span aria-hidden="true" className="hidden sm:inline">
          {activePm}
        </span>
        <ChevronDown aria-hidden="true" className="hidden size-3 sm:block" />
      </button>
    ),
  };
}
