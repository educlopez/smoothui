import type { PackageManager } from "@docs/hooks/use-package-manager";
import { cn } from "@repo/shadcn-ui/lib/utils";

export const packageManagers = [
  "pnpm",
  "npm",
  "yarn",
  "bun",
] as const satisfies readonly PackageManager[];

export function PackageManagerIcon({ id }: { id: PackageManager }) {
  if (id === "pnpm") {
    return (
      <>
        <BrandImage
          className="in-[.overlay-surface]:hidden dark:hidden"
          name="pnpm-standard"
        />
        <BrandImage
          className="in-[.overlay-surface]:block hidden dark:block"
          name="pnpm"
        />
      </>
    );
  }
  return <BrandImage name={id} />;
}

function BrandImage({
  className,
  name,
}: {
  className?: string;
  name: PackageManager | "pnpm-standard";
}) {
  return (
    // biome-ignore lint/performance/noImgElement: local brand SVGs are already optimized.
    <img
      alt=""
      aria-hidden="true"
      className={cn("size-4 shrink-0 object-contain", className)}
      draggable={false}
      height={16}
      src={`/brand/package-managers/${name}.svg`}
      width={16}
    />
  );
}
