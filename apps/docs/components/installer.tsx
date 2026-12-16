"use client";

import { AddToKitButton } from "@docs/components/add-to-kit-button";
import { DocsTabButton } from "@docs/components/docs-tab-button";
import { FloatCopyAction } from "@docs/components/float-copy-action";
import { Icon as BrandMark } from "@docs/components/icon";
import {
  PackageManagerIcon,
  packageManagers,
} from "@docs/components/package-manager-icons";
import { useInstallCli } from "@docs/hooks/use-install-cli";
import type { PackageManager } from "@docs/hooks/use-package-manager";
import { usePackageManager } from "@docs/hooks/use-package-manager";
import { prettify } from "@docs/lib/kit-context";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { type ComponentPropsWithoutRef, useId, useState } from "react";

interface InstallerProps {
  /** Show the "Add to bundle" button (default true). */
  addToKit?: boolean;
  packageName: string;
  /** Require the UI SDK shadcn registry instead of offering a choice. */
  uiSdk?: boolean | "required";
}

export const SmoothUIIcon = () => <BrandMark className="size-4" />;

export const ShadcnIcon = () => (
  <svg
    aria-hidden="true"
    className="size-4"
    viewBox="0 0 256 256"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M208 128L128 208"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="32"
    />
    <path
      d="M192 40L40 192"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="32"
    />
  </svg>
);

const CLI_TABS = [
  { Icon: SmoothUIIcon, id: "smoothui", label: "SmoothUI CLI" },
  { Icon: ShadcnIcon, id: "shadcn", label: "shadcn CLI" },
] as const;

const CommandPre = ({
  className,
  ...props
}: ComponentPropsWithoutRef<"pre">) => (
  <section
    aria-label="Install command"
    className="focus-ring min-w-0 flex-1 overflow-x-auto outline-none focus-visible:ring-inset"
    // biome-ignore lint/a11y/noNoninteractiveTabindex: make long commands horizontally scrollable by keyboard.
    tabIndex={0}
  >
    <pre
      {...props}
      className={cn(
        "m-0 py-1 font-mono text-foreground text-xs leading-5",
        className
      )}
    />
  </section>
);

const COMMAND_HIGHLIGHT_OPTIONS = {
  components: { pre: CommandPre },
  themes: { dark: "github-dark", light: "github-light" },
};

export const Installer = ({
  packageName,
  addToKit = true,
  uiSdk = false,
}: InstallerProps) => {
  // Shared with each block's toolbar rather than local: both are answering
  // "how do I install this", and they should not disagree.
  const [preferredTab, setActiveTab] = useInstallCli();
  const [activePm, setActivePm] = usePackageManager();
  const [edition, setEdition] = useState<"standard" | "ui-sdk">("standard");
  const selectionId = useId();
  const requiresUiSdk = uiSdk === "required";
  const activeTab = requiresUiSdk ? "shadcn" : preferredTab;
  const useSdkCommand = requiresUiSdk || (uiSdk && edition === "ui-sdk");
  const namespace = useSdkCommand ? "@smoothui-sdk" : "@smoothui";

  const smoothuiCommand = `npx smoothui-cli add ${packageName}`;

  const shadcnCommands: Record<PackageManager, string> = {
    bun: `bunx shadcn add ${namespace}/${packageName}`,
    npm: `npx shadcn@latest add ${namespace}/${packageName}`,
    pnpm: `pnpm dlx shadcn add ${namespace}/${packageName}`,
    yarn: `yarn dlx shadcn add ${namespace}/${packageName}`,
  };
  const command =
    activeTab === "smoothui" ? smoothuiCommand : shadcnCommands[activePm];

  return (
    <div className="docs-panel not-prose w-full min-w-0">
      <div className="docs-tab-rail flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-t-[inherit] bg-card">
        {requiresUiSdk ? (
          <span className="flex min-w-0 items-center gap-1.5 px-2.5 text-foreground text-xs">
            <ShadcnIcon />
            shadcn CLI
          </span>
        ) : (
          <fieldset className="flex min-w-0 items-center gap-0.5">
            <legend className="sr-only">Install CLI</legend>
            {CLI_TABS.map(({ Icon, id, label }) => (
              <DocsTabButton
                aria-pressed={activeTab === id}
                key={id}
                onClick={() => setActiveTab(id)}
                selected={activeTab === id}
                selectionId={selectionId}
              >
                <Icon />
                {label}
              </DocsTabButton>
            ))}
          </fieldset>
        )}

        {addToKit ? (
          <AddToKitButton
            className={activeTab === "smoothui" ? "ms-auto" : undefined}
            size="xs"
            slug={packageName}
            title={prettify(packageName)}
          />
        ) : null}
        {activeTab === "shadcn" ? (
          <div className="relative ms-auto flex shrink-0 items-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute start-2 flex items-center"
            >
              <PackageManagerIcon id={activePm} />
            </span>
            <select
              aria-label="Package manager"
              className="docs-inset-control focus-ring state-transition min-h-8 pointer-coarse:min-h-10 cursor-pointer appearance-none rounded-md border border-border bg-background ps-7 pe-6 text-foreground text-xs outline-none hover:bg-muted"
              onChange={(event) => {
                const id = packageManagers.find(
                  (pm) => pm === event.target.value
                );
                if (id) {
                  setActivePm(id);
                }
              }}
              value={activePm}
            >
              {packageManagers.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute end-1.5 size-3.5 text-muted-foreground"
            />
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-1 rounded-b-[inherit] border-border border-t bg-muted/40 py-0.5 ps-2.5 pe-1">
        <DynamicCodeBlock
          code={command}
          lang="bash"
          options={COMMAND_HIGHLIGHT_OPTIONS}
        />
        {activeTab === "shadcn" && uiSdk === true ? (
          <select
            aria-label="Registry edition"
            className="docs-inset-control focus-ring state-transition min-h-8 pointer-coarse:min-h-10 max-w-27 shrink-0 rounded-md border border-border bg-background px-2 text-foreground text-xs outline-none hover:bg-muted"
            onChange={(event) =>
              setEdition(
                event.target.value === "ui-sdk" ? "ui-sdk" : "standard"
              )
            }
            value={edition}
          >
            <option value="standard">Base / Radix</option>
            <option value="ui-sdk">UI SDK</option>
          </select>
        ) : null}
        <FloatCopyAction
          key={command}
          label="Copy install command"
          value={command}
          variant="ghost-icon"
        />
      </div>
      {activeTab === "shadcn" && useSdkCommand ? (
        <p className="m-0 border-border border-t px-2.5 py-2 text-muted-foreground text-xs">
          <Link
            className="focus-ring rounded-sm underline"
            href={
              requiresUiSdk
                ? "/docs/guides/ui-sdk#set-up-the-registry"
                : "/docs/guides/ui-sdk"
            }
          >
            Set up the UI SDK registry
          </Link>{" "}
          before running this command.
        </p>
      ) : null}
    </div>
  );
};
