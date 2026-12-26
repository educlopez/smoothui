import { readFileSync } from "node:fs";
import path from "node:path";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { contrast, linearLuminance } from "../../../test-utils/contrast";
import { render, screen } from "../../../test-utils/render";
import Select from "../index";

const MIN_TEXT_CONTRAST = 4.5;
const THEME_CSS = path.resolve(
  import.meta.dirname,
  "../../../../../apps/docs/app/smoothui.css",
);

const BRAND_FILL = /text-white|bg-accent/;
const VAR_REFERENCE = /^var\((--[\w-]+)\)$/;

/** Body of the first top-level rule that starts with `selector {`. */
const ruleBody = (css: string, selector: string): string => {
  const start = css.indexOf(`\n${selector} {`);
  if (start === -1) {
    throw new Error(`rule ${selector} not found`);
  }
  return css.slice(start, css.indexOf("\n}", start));
};

/** Declared value of `token` in the rule body, without the trailing `;`. */
const declaredValue = (body: string, token: string): string | undefined =>
  body
    .split("\n")
    .find((entry) => entry.trim().startsWith(`${token}:`))
    ?.trim()
    .slice(token.length + 1)
    .replace(";", "")
    .trim();

/**
 * Relative luminance of subtly tinted OKLCH neutrals. Some roles
 * point at ramp steps (`var(--color-smooth-950)`), so one `var()` hop is
 * followed within the same rule body.
 */
const neutralLuminance = (body: string, token: string): number => {
  const value = declaredValue(body, token);
  const reference = value?.match(VAR_REFERENCE)?.[1];
  const resolved = reference ? declaredValue(body, reference) : value;
  if (!resolved) {
    throw new Error(`Missing token ${token}`);
  }
  return linearLuminance(resolved);
};

describe("Select option highlight contrast", () => {
  it("uses a neutral highlight instead of brand pink with white text", async () => {
    const user = userEvent.setup();
    render(
      <Select
        aria-label="Fruit"
        options={[
          { label: "Apple", value: "apple" },
          { label: "Banana", value: "banana" },
        ]}
      />,
    );
    await user.click(screen.getByRole("combobox", { name: "Fruit" }));
    await user.keyboard("{ArrowDown}");
    const options = screen.getAllByRole("option");
    expect(options.length).toBe(2);
    for (const option of options) {
      expect(option.className).not.toMatch(BRAND_FILL);
    }
    expect(options[0]?.classList.contains("bg-muted")).toBe(true);
    expect(options[0]?.classList.contains("text-foreground")).toBe(true);
    expect(options[1]?.classList.contains("hover:bg-muted")).toBe(true);
  });

  it.each([
    [":root", "light"],
    [".dark", "dark"],
  ])("foreground on muted reaches 4.5:1 in %s (%s)", (selector) => {
    const css = readFileSync(THEME_CSS, "utf8");
    const body = ruleBody(css, selector);
    const ratio = contrast(
      neutralLuminance(body, "--color-foreground"),
      neutralLuminance(body, "--color-muted"),
    );
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});
