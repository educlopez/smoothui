import type { RegistryCss, RegistryItem } from "../types.js";

// Keep the app's global CSS untouched. Tailwind must see these rules through
// an @import in the same stylesheet as its own @import "tailwindcss".
const rules = (css: RegistryCss): string =>
  Object.entries(css)
    .map(([key, value]) => {
      if (typeof value === "string") {
        return `${key}: ${value};`;
      }
      if (key.startsWith("@apply ") || key.startsWith("@import ")) {
        return `${key};`;
      }
      return `${key} {\n${rules(value)}\n}`;
    })
    .join("\n");

const selectors = { dark: ".dark", light: ":root", theme: "@theme inline" };

export const registryStylesheet = ({ css, cssVars }: RegistryItem): string => {
  const styles: RegistryCss = {};
  for (const mode of ["theme", "light", "dark"] as const) {
    const vars = cssVars?.[mode];
    if (vars) {
      styles[selectors[mode]] = Object.fromEntries(
        Object.entries(vars).map(([key, value]) => [`--${key}`, value]),
      );
    }
  }
  return rules({ ...styles, ...css });
};
