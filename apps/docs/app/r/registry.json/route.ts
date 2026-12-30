import {
  getAllPackageNames,
  getPackage,
  isLibFilePackage,
} from "@docs/lib/package";
import { getSkill } from "@docs/lib/registry-skill";
import { getAllThemeNames, getTheme } from "@docs/lib/registry-themes";
import { NextResponse } from "next/server";
import type { Registry } from "shadcn/schema";

// Build at deploy time only — registry only changes on deploy
export const dynamic = "force-static";
export const revalidate = false;

export const GET = async () => {
  const response: Registry = {
    homepage: "https://smoothui.dev/",
    items: [],
    name: "smoothui",
  };

  const allPackageNames = (await getAllPackageNames()).filter(
    (name) => !isLibFilePackage(name),
  );

  const resolvedPackages = await Promise.all(
    allPackageNames.map(async (name) => {
      try {
        const pkg = await getPackage(name);

        // Skip packages without any files or CSS
        if (
          (!pkg.files || pkg.files.length === 0) &&
          (!pkg.css || Object.keys(pkg.css).length === 0)
        ) {
          return null;
        }

        return pkg;
      } catch {
        // skip packages that fail
        return null;
      }
    }),
  );

  for (const pkg of resolvedPackages) {
    if (pkg) {
      response.items.push(pkg);
    }
  }

  for (const themeName of getAllThemeNames()) {
    const theme = getTheme(themeName);

    if (theme) {
      response.items.push(theme);
    }
  }

  response.items.push(await getSkill());

  return NextResponse.json(response);
};
