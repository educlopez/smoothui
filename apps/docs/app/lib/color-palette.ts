const OKLCH_REGEX = /oklch\(([^)]+)\)/;
const COLOR_WHITESPACE = /\s+/;
const MAX_LIGHTNESS = 1.0;
const LIGHT_ADJUSTMENT = 0.1;
const LIGHTER_ADJUSTMENT = 0.2;
const CHROMA_LIGHT_ADJUSTMENT = 0.05;
const CHROMA_LIGHTER_ADJUSTMENT = 0.1;
const OPACITY_LIGHT = 0.7;
const OPACITY_LIGHTER = 0.5;
const PINK_ART_HUE = 352.53;

export const COLOR_STORAGE_KEY = "smoothui-colors";

interface ColorVariations {
  lightColor: string;
  lighterColor: string;
}

interface ColorPalette {
  primary: string;
  primaryLight: string;
  primaryLighter: string;
  secondary: string;
  secondaryLight: string;
  secondaryLighter: string;
}

function updateShadowCustomCandy(candySecondary: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.style.setProperty(
    "--shadow-custom-brand",
    `0px 1px 2px #0006, 0px 0px 0px 1px ${candySecondary}, inset 0px .75px 0px #fff3`
  );
}

function generateColorVariations(baseColor: string): ColorVariations {
  if (baseColor.startsWith("oklch")) {
    const lightColor = baseColor.replace(OKLCH_REGEX, (_match, values) => {
      const parts = values.split(" ");
      const lightness = Math.min(
        Number.parseFloat(parts[0]) + LIGHT_ADJUSTMENT,
        MAX_LIGHTNESS
      );
      const chroma = Math.max(
        Number.parseFloat(parts[1]) - CHROMA_LIGHT_ADJUSTMENT,
        0
      );
      const [, , hue] = parts;
      return `oklch(${lightness} ${chroma} ${hue})`;
    });

    const lighterColor = baseColor.replace(OKLCH_REGEX, (_match, values) => {
      const parts = values.split(" ");
      const lightness = Math.min(
        Number.parseFloat(parts[0]) + LIGHTER_ADJUSTMENT,
        MAX_LIGHTNESS
      );
      const chroma = Math.max(
        Number.parseFloat(parts[1]) - CHROMA_LIGHTER_ADJUSTMENT,
        0
      );
      const [, , hue] = parts;
      return `oklch(${lightness} ${chroma} ${hue})`;
    });

    return { lightColor, lighterColor };
  }

  const lightColor = baseColor.replace(")", ` / ${OPACITY_LIGHT})`);
  const lighterColor = baseColor.replace(")", ` / ${OPACITY_LIGHTER})`);

  return { lightColor, lighterColor };
}

export function generateColorPalette(
  primaryColor: string,
  secondaryColor: string
): ColorPalette {
  const primaryVariations = generateColorVariations(primaryColor);
  const secondaryVariations = generateColorVariations(secondaryColor);

  return {
    primary: primaryColor,
    primaryLight: primaryVariations.lightColor,
    primaryLighter: primaryVariations.lighterColor,
    secondary: secondaryColor,
    secondaryLight: secondaryVariations.lightColor,
    secondaryLighter: secondaryVariations.lighterColor,
  };
}

export function applyColorPalette(
  primaryColor: string,
  secondaryColor: string
) {
  if (typeof document === "undefined") {
    return;
  }

  const palette = generateColorPalette(primaryColor, secondaryColor);
  const root = document.documentElement;

  root.dataset.customAccent = "";
  root.style.setProperty("--color-brand", palette.primary);
  const hue = Number.parseFloat(
    OKLCH_REGEX.exec(palette.primary)?.[1]?.trim().split(COLOR_WHITESPACE)[2] ??
      ""
  );
  root.style.setProperty(
    "--landing-art-hue",
    Number.isFinite(hue) ? `${hue - PINK_ART_HUE}deg` : "0deg"
  );
  root.style.setProperty("--color-brand-light", palette.primaryLight);
  root.style.setProperty("--color-brand-lighter", palette.primaryLighter);
  root.style.setProperty("--color-brand-secondary", palette.secondary);
  root.style.setProperty(
    "--color-brand-secondary-light",
    palette.secondaryLight
  );
  root.style.setProperty(
    "--color-brand-secondary-lighter",
    palette.secondaryLighter
  );

  updateShadowCustomCandy(palette.secondary);
}

export function resetColorPalette() {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  delete root.dataset.customAccent;
  const variablesToRemove = [
    "--color-brand",
    "--landing-art-hue",
    "--color-brand-light",
    "--color-brand-lighter",
    "--color-brand-secondary",
    "--color-brand-secondary-light",
    "--color-brand-secondary-lighter",
    "--shadow-custom-brand",
  ];

  for (const variable of variablesToRemove) {
    root.style.removeProperty(variable);
  }
}

export function persistColorPalette(
  primaryColor: string,
  secondaryColor: string
) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    COLOR_STORAGE_KEY,
    JSON.stringify({ candy: primaryColor, candySecondary: secondaryColor })
  );
}
