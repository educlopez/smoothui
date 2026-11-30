import { MediaCatalogue } from "@docs/components/gallery/media-catalogue";
import { getAllThemeNames, getTheme } from "@docs/lib/registry-themes";
import {
  DEFAULT_STUDIO_STATE,
  encodeStudioPreset,
} from "@docs/lib/studio-preset";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function ThemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = await searchParams;
  if (Object.keys(values).length === 0) {
    const entries = getAllThemeNames().flatMap((name) => {
      const theme = getTheme(name);
      if (!theme?.title) {
        return [];
      }
      const preset = encodeStudioPreset({
        ...DEFAULT_STUDIO_STATE,
        palette: name.replace("theme-", ""),
      });
      return [
        {
          href:
            name === "theme"
              ? "/docs/guides/themes"
              : `/playground?preset=${preset}`,
          slug: name === "theme" ? "theme-base" : name,
          title: theme.title,
        },
      ];
    });
    return (
      <main className="docs-type mx-auto max-w-7xl px-4 pt-12 pb-24 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-allo-display font-semibold text-4xl tracking-tight">
              Themes
            </h1>
            <p className="mt-2 text-muted-foreground">
              See each palette in light and dark.
            </p>
          </div>
          <Link
            className="focus-ring rounded-md px-2 py-2 text-muted-foreground text-sm underline-offset-4 outline-none hover:underline"
            href="/playground"
          >
            Open Theme Studio
          </Link>
        </div>
        <MediaCatalogue entries={entries} />
      </main>
    );
  }
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        query.append(key, item);
      }
    } else if (value !== undefined) {
      query.set(key, value);
    }
  }
  const suffix = query.toString();
  redirect(`/playground${suffix ? `?${suffix}` : ""}`);
}
