import { resolveRegistryName } from "@docs/lib/legacy-registry";
import { getAllPackageNameMapping, getPackage } from "@docs/lib/package";
import {
  isAriaStyle,
  isKnownRegistryStyle,
  isUiSdkStyle,
  UNSUPPORTED_ARIA_STYLE_ERROR,
} from "@docs/lib/registry-style";
import { createUiSdkRegistry } from "@docs/lib/registry-ui-sdk";
import { NextResponse } from "next/server";

const FILTERED_PACKAGES = new Set([
  "shadcn-ui",
  "typescript-config",
  "patterns",
]);

const notFoundJson = () =>
  NextResponse.json({ error: "Package not found" }, { status: 404 });

/**
 * Resolve a registry short name (including v4 aliases) to a package payload.
 * Unknown names return 404 JSON, never 500.
 */
export const getRegistryPackageResponse = async (
  shortName: string,
  style: string | null
): Promise<NextResponse> => {
  if (isAriaStyle(style)) {
    return NextResponse.json(
      { error: UNSUPPORTED_ARIA_STYLE_ERROR },
      { status: 404 }
    );
  }

  if (style !== null && style !== "" && !isKnownRegistryStyle(style)) {
    return notFoundJson();
  }

  const canonicalName = resolveRegistryName(shortName);

  if (FILTERED_PACKAGES.has(canonicalName) || canonicalName === "index") {
    return notFoundJson();
  }

  if (isUiSdkStyle(style)) {
    try {
      const { resolve } = await createUiSdkRegistry();
      const result = await resolve(canonicalName);
      if (result.status === "unavailable") {
        return NextResponse.json(
          {
            error: "Not available in the UI SDK edition",
            reason: result.reason,
          },
          { status: 404 }
        );
      }
      return NextResponse.json(result.item);
    } catch {
      return NextResponse.json(
        { error: "Failed to get UI SDK package" },
        { status: 500 }
      );
    }
  }

  const mapping = await getAllPackageNameMapping();
  const fullPackageName = mapping.get(canonicalName);

  if (!fullPackageName) {
    return notFoundJson();
  }

  try {
    const pkg = await getPackage(fullPackageName, style);
    return NextResponse.json(pkg);
  } catch (error) {
    return NextResponse.json(
      { details: error, error: "Failed to get package" },
      { status: 500 }
    );
  }
};
