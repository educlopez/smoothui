"use client";

import {
  PackageManagerIcon,
  packageManagers,
} from "@docs/components/package-manager-icons";
import type { PackageManager } from "@docs/hooks/use-package-manager";
import { usePackageManager } from "@docs/hooks/use-package-manager";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";

interface PackageManagerTabsProps {
  bun: string;
  npm: string;
  pnpm: string;
  yarn: string;
}

export const PackageManagerTabs = ({
  pnpm,
  npm,
  yarn,
  bun,
}: PackageManagerTabsProps) => {
  const [activePm, setActivePm] = usePackageManager();

  const commands: Record<PackageManager, string> = { bun, npm, pnpm, yarn };
  const currentCommand = commands[activePm];

  return (
    <div className="docs-panel not-prose my-4 overflow-hidden">
      <fieldset className="docs-tab-rail flex min-w-0 flex-wrap items-center gap-0.5 bg-muted/50">
        <legend className="sr-only">Package manager</legend>
        {packageManagers.map((id) => {
          const isActive = activePm === id;
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                "docs-inset-control install-tab state-transition",
                isActive
                  ? "border-border bg-background text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              key={id}
              onClick={() => setActivePm(id)}
              type="button"
            >
              <PackageManagerIcon id={id} />
              {id}
            </button>
          );
        })}
      </fieldset>

      {/* Code block with Shiki highlighting */}
      <div className="border-border border-t [&_figure]:my-0! [&_figure]:rounded-none! [&_figure]:border-0 [&_pre]:rounded-none!">
        <DynamicCodeBlock code={currentCommand} lang="bash" />
      </div>
    </div>
  );
};
