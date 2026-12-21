import { cn } from "@repo/shadcn-ui/lib/utils";

export function SoundWaveform({
  bins,
  className,
}: {
  bins: readonly number[];
  className?: string;
}) {
  const path = bins
    .map((value, position) => {
      const height = Math.max(1, value);
      return `M${position * 3 + 1.5} ${12 - height / 2}v${height}`;
    })
    .join(" ");

  return (
    <svg
      aria-hidden="true"
      className={cn("block h-8 w-full", className)}
      fill="none"
      preserveAspectRatio="none"
      viewBox={`0 0 ${bins.length * 3} 24`}
    >
      <path
        d={path}
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.25"
      />
    </svg>
  );
}
