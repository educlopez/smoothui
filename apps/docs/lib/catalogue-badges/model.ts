export interface CatalogueBaseline {
  /** The main SHA immediately before the current featured release. */
  previousMain: string;
  slugs: readonly string[];
  updateIds: readonly string[];
}

export type UpdateLedger = Readonly<Record<string, readonly string[]>>;

export function createCatalogueBadges(
  baseline: CatalogueBaseline,
  ledger: UpdateLedger,
  renames: readonly (readonly [string, string])[] = [],
  isRecent: (slug: string) => boolean = () => true,
) {
  const aliases = new Map(renames);
  const canonical = (slug: string) => {
    const seen = new Set<string>();
    let current = slug;
    for (
      let next = aliases.get(current);
      next && !seen.has(next);
      next = aliases.get(current)
    ) {
      seen.add(current);
      current = next;
    }
    return current;
  };
  const existing = new Set(baseline.slugs.map(canonical));
  const publishedIds = new Set(baseline.updateIds);
  const updated = new Set(
    Object.entries(ledger).flatMap(([id, slugs]) =>
      publishedIds.has(id) ? [] : slugs.map(canonical),
    ),
  );

  return (slug: string): "New" | "Updated" | undefined => {
    const key = canonical(slug);
    if (!existing.has(key) && isRecent(key)) {
      return "New";
    }
    return updated.has(key) ? "Updated" : undefined;
  };
}
