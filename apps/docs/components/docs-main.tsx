"use client";

import { cn } from "@repo/smoothui-utils";
import { useDocsPage } from "fumadocs-ui/layouts/notebook/page";
import type { ComponentProps } from "react";

// Keep the notebook grid and full-width variant, but expose a main landmark
// instead of the default article (there is no enclosing main in this layout).
export function DocsMain({ className, ...props }: ComponentProps<"article">) {
  const {
    props: { full },
  } = useDocsPage();
  return (
    <main
      {...props}
      className={cn(
        "flex flex-col gap-4 px-4 py-6 [grid-area:main] *:max-w-[900px] md:px-6 md:pt-8 xl:px-8 xl:pt-14",
        full && "*:max-w-[1285px]",
        className,
      )}
      data-full={full}
      id="nd-page"
    />
  );
}
