import { cn } from "@repo/shadcn-ui/lib/utils";
import type { ComponentPropsWithoutRef } from "react";

// From the Blood README (MIT), https://github.com/anomalyco/blood
const CODE = `fn page_count(rows: u64) -> u64 { rows / 25 }

test "all rows fit on the pages" (seed: u64, mut random: std.Tape) {
    let rows = random.pick(1000)
    assert page_count(rows) * 25 >= rows
}`;

export const BloodSource = ({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"figure">) => (
  <figure
    {...props}
    className={cn(
      "w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card text-card-foreground",
      className,
    )}
  >
    <figcaption className="flex items-center justify-between border-border border-b px-4 py-3 font-mono text-muted-foreground text-xs">
      main.blood
      {children}
    </figcaption>
    <pre className="whitespace-pre-wrap p-4 font-mono text-[13px] leading-6">
      <code>{CODE}</code>
    </pre>
  </figure>
);
