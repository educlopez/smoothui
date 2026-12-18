import type { PackageManager } from "@docs/hooks/use-package-manager";

export const packageManagers = [
  "pnpm",
  "npm",
  "yarn",
  "bun",
] as const satisfies readonly PackageManager[];

export function PackageManagerIcon({ id }: { id: PackageManager }) {
  return (
    // biome-ignore lint/performance/noImgElement: Local brand SVGs are already optimized.
    <img
      alt=""
      aria-hidden="true"
      className="size-4 shrink-0 object-contain"
      draggable={false}
      height={16}
      src={`/brand/package-managers/${id}.svg`}
      width={16}
    />
  );
}
