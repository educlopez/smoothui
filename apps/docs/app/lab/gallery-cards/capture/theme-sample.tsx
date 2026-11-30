"use client";

import { Moon, Sun } from "lucide-react";
import { type CSSProperties, useState } from "react";

interface ThemeSampleProps {
  dark: Record<string, string>;
  light: Record<string, string>;
}

const themeStyle = (vars: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(vars).map(([key, value]) => [`--sample-${key}`, value])
  ) as CSSProperties;

export function ThemeSample({ dark, light }: ThemeSampleProps) {
  const [isDark, setIsDark] = useState(false);

  return (
    <div
      className="w-full max-w-[19rem] rounded-2xl border border-(--sample-border) bg-(--sample-background) p-4 text-(--sample-foreground)"
      style={themeStyle(isDark ? dark : light)}
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="font-medium">Workspace</p>
          <p className="text-(--sample-muted-foreground) text-xs">
            Preferences
          </p>
        </div>
        <button
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="focus-ring grid size-10 place-items-center rounded-full bg-(--sample-muted) outline-none"
          onClick={() => setIsDark((value) => !value)}
          type="button"
        >
          {isDark ? (
            <Sun aria-hidden="true" size={16} />
          ) : (
            <Moon aria-hidden="true" size={16} />
          )}
        </button>
      </div>
      <div className="mb-2 flex justify-between text-xs">
        <span>Storage</span>
        <span>68%</span>
      </div>
      <div
        aria-hidden="true"
        className="mb-5 h-2 overflow-hidden rounded-full bg-(--sample-muted)"
      >
        <div className="h-full w-2/3 rounded-full bg-(--sample-accent)" />
      </div>
      <ul aria-label="Theme palette" className="flex gap-2">
        {["accent", "chart-2", "chart-3", "chart-4", "chart-5"].map((color) => (
          <li
            aria-hidden="true"
            className="size-7 rounded-full"
            key={color}
            style={{ backgroundColor: `var(--sample-${color})` }}
          />
        ))}
      </ul>
    </div>
  );
}
