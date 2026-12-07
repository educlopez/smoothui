"use client";

import { AddToKitButton } from "@docs/components/add-to-kit-button";
import { DocsTabButton } from "@docs/components/docs-tab-button";
import { FloatCopyAction } from "@docs/components/float-copy-action";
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

export const SmoothUIIcon = () => (
  <svg
    aria-hidden="true"
    className="size-4"
    fill="currentColor"
    viewBox="0 0 512 512"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M329.205 6.05469C331.396 0.985458 337.281 -1.34888 342.351 0.84082L355.644 6.58301C356.018 6.74496 356.377 6.93032 356.722 7.13086L439.729 42.9902C444.799 45.1805 447.134 51.066 444.944 56.1357L439.202 69.4277C437.012 74.4976 431.126 76.8315 426.056 74.6416L351.12 42.2705L330.918 89.0332C376.141 114.344 408.567 159.794 416.052 213.239H429.756V278.752H397.765L397.27 282.408L386.144 369.047C383.266 392.108 380.937 415.238 377.957 438.284C376.66 448.318 375.865 459.058 373.398 468.858C372.384 471.375 371.168 473.657 369.527 475.817C353.072 497.475 312.68 504.556 287.003 508.111C273.789 510.037 260.45 510.964 247.098 510.888C217.287 510.485 162.338 502.749 138.37 484.41C133.049 480.338 128.118 475.314 126.057 468.793C124.143 462.739 123.772 455.672 122.899 449.391L117.649 411.719L99.9443 278.752H67.7119V213.239H80.5723C92.1014 130.913 162.808 67.5599 248.312 67.5596C266.066 67.5596 283.183 70.2933 299.265 75.3594L329.205 6.05469ZM298.618 347.714C290.008 349.185 284.699 357.994 277.604 362.6C260.758 373.533 233.532 371.369 217.451 359.928C211.198 355.48 206.551 346.709 197.798 348.069C194.209 348.628 190.796 350.598 188.722 353.611C186.781 356.428 186.276 360.028 186.956 363.345C188.187 369.351 193.243 374.041 197.507 378.105C213.771 391.889 237.722 397.757 258.754 395.938C277.382 394.327 294.852 386.112 306.932 371.629C309.792 368.2 311.798 364.372 311.3 359.786C310.918 356.283 309.287 352.397 306.453 350.188C304.098 348.351 301.526 347.879 298.618 347.714ZM187.43 188.242C177.489 188.242 169.43 196.301 169.43 206.242V305.578C169.43 315.519 177.489 323.578 187.43 323.578H194.529C204.47 323.578 212.529 315.519 212.529 305.578V206.242C212.529 196.301 204.47 188.242 194.529 188.242H187.43ZM302.939 188.242C292.998 188.242 284.94 196.301 284.939 206.242V305.578C284.939 315.519 292.998 323.578 302.939 323.578H310.04C319.981 323.578 328.04 315.519 328.04 305.578V206.242C328.04 196.301 319.981 188.242 310.04 188.242H302.939Z" />
  </svg>
);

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
