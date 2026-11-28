import { cn } from "@repo/shadcn-ui/lib/utils";

export interface LastModifiedProps {
  className?: string;
  /**
   * The last modified timestamp in milliseconds
   */
  lastModified: number;
}

export function LastModified({ lastModified, className }: LastModifiedProps) {
  const date = new Date(lastModified);
  const formattedDate = date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <p className={cn("text-foreground/70 text-sm tabular-nums", className)}>
      Last updated: {formattedDate}
    </p>
  );
}
