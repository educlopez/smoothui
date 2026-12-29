import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findUngatedResolvedTheme,
  scanDocsThemeHydration,
} from "./theme-hydration";

const ROOT = path.resolve(import.meta.dirname, "..");

// Theme switcher from apps/docs/components/blog-float-nav.tsx before #365.
const BLOG_NAV_BEFORE_365 = `"use client";
import { useTheme } from "next-themes";
import { IconMoonFill24, IconSunFill24 } from "nucleo-core-fill-24";

function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  return (
    <button onClick={toggleTheme} type="button">
      {resolvedTheme === "dark" ? (
        <IconSunFill24 size={16} />
      ) : (
        <IconMoonFill24 size={16} />
      )}
    </button>
  );
}
`;

const GATED_RENDER = `"use client";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;
export function Demo() {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return <span>{dark ? "Dark" : "Light"}</span>;
}
`;

describe("theme hydration", () => {
  it("flags the blog theme icons that #365 replaced with CSS", () => {
    expect(
      findUngatedResolvedTheme(
        "apps/docs/components/blog-float-nav.tsx",
        BLOG_NAV_BEFORE_365,
      ),
    ).toEqual([
      expect.objectContaining({
        file: "apps/docs/components/blog-float-nav.tsx",
        line: 11,
        text: 'resolvedTheme === "dark"',
      }),
    ]);
  });

  it("allows a mounted gate, a click handler, and an effect", () => {
    expect(findUngatedResolvedTheme("gated.tsx", GATED_RENDER)).toEqual([]);
    expect(
      findUngatedResolvedTheme(
        "effect.tsx",
        `import { useEffect } from "react";
import { useTheme } from "next-themes";
export function Studio() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme === "dark" || resolvedTheme === "light") {
      return;
    }
  }, [resolvedTheme]);
  return null;
}
`,
      ),
    ).toEqual([]);
  });

  it("flags the portfolio island theme tile until it waits for mount", () => {
    const findings = findUngatedResolvedTheme(
      "apps/docs/examples/portfolio-island/views.tsx",
      `import { useTheme } from "next-themes";
export function ThemeView() {
  const { resolvedTheme, setTheme } = useTheme();
  const toggle = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  const dark = resolvedTheme === "dark";
  return <button aria-pressed={dark} onClick={toggle} type="button" />;
}
`,
    );
    expect(findings).toEqual([
      expect.objectContaining({
        line: 5,
        text: 'resolvedTheme === "dark"',
      }),
    ]);
  });

  const inComponent = (body: string) =>
    findUngatedResolvedTheme("fixture.tsx", `function Demo() {\n${body}\n}\n`)
      .length;

  it.each([
    [
      "an alias",
      `const { resolvedTheme: theme } = useTheme(); return <i>{theme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a property",
      `const theme = useTheme(); return <i>{theme.resolvedTheme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a render prop",
      `return <Render>{() => resolvedTheme === "dark" ? 1 : 2}</Render>;`,
    ],
    [
      "a handler name called while rendering",
      `const toggleLabel = () => resolvedTheme === "dark" ? 1 : 2; return <i>{toggleLabel()}</i>;`,
    ],
    [
      "a negated guard",
      `return <i>{!mounted && resolvedTheme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a hoisted helper called before the guard",
      `const label = renderLabel(); if (!mounted) return <i>{label}</i>; function renderLabel() { return resolvedTheme === "dark" ? 1 : 2; } return <i>{label}</i>;`,
    ],
    [
      "a render prop that shares its name with a handler elsewhere",
      `const label = () => resolvedTheme === "dark" ? 1 : 2; return <Render render={label} />; } function Other() { const label = () => null; return <button onClick={label} />;`,
    ],
    [
      "a handler that is also a render prop",
      `const label = () => resolvedTheme === "dark" ? 1 : 2; return <><Render render={label} /><button onClick={label} /></>;`,
    ],
    [
      "a helper called both before and after the guard",
      `const early = renderLabel(); if (!mounted) return early; function renderLabel() { return resolvedTheme === "dark" ? 1 : 2; } return <i>{renderLabel()}</i>;`,
    ],
    [
      "a call in an effect's dependencies",
      `function label() { return resolvedTheme === "dark"; } useEffect(() => {}, [label()]); return null;`,
    ],
    [
      "an exported component that this file only renders after mount",
      `return <i>{mounted && <Badge />}</i>; } export function Badge() { const { resolvedTheme } = useTheme(); return <i>{resolvedTheme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a function run on the spot in an effect's dependencies",
      `useEffect(() => {}, [(() => resolvedTheme === "dark")()]); return null;`,
    ],
    [
      "helpers that call each other before the guard",
      `const early = first(); if (!mounted) return early; function first() { return resolvedTheme === "dark" ? 1 : second(); } function second() { return first(); } return null;`,
    ],
  ])("flags %s", (_name, body) => {
    expect(inComponent(body)).toBe(1);
  });

  it.each([
    [
      "an early return before mount",
      `if (!mounted) return null; return <i>{resolvedTheme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a mounted branch",
      `return <i>{mounted ? (resolvedTheme === "dark" ? 1 : 2) : 2}</i>;`,
    ],
    [
      "a handler attribute",
      `return <button onClick={() => setDark(resolvedTheme === "dark")} />;`,
    ],
    [
      "a handler reached through a wrapper",
      `const handleToggle = () => setDark(resolvedTheme === "dark"); const click = () => handleToggle(); return <button onClick={click} />;`,
    ],
    [
      "handlers that call each other",
      `const handleEven = (n) => n === 0 ? resolvedTheme === "dark" : handleOdd(n - 1); const handleOdd = (n) => n === 0 ? false : handleEven(n - 1); return <button onClick={() => handleEven(2)} />;`,
    ],
    [
      "the same name in another component",
      `const { resolvedTheme: theme } = useTheme(); return <i>{mounted && theme === "dark"}</i>; } function Badge({ theme }) { return <i>{theme === "dark" ? 1 : 2}</i>;`,
    ],
    [
      "a helper only called after the guard",
      `if (!mounted) return null; function renderLabel() { return resolvedTheme === "dark" ? 1 : 2; } return <i>{renderLabel()}</i>;`,
    ],
    [
      "a call inside an effect",
      `function label() { return resolvedTheme === "dark"; } useEffect(() => { label(); }, []); return null;`,
    ],
    [
      "a render prop used after the guard",
      `const handleLabel = () => resolvedTheme === "dark" ? 1 : 2; if (!mounted) return null; return <Render render={handleLabel} />;`,
    ],
    [
      "a loop variable that shares the handler's name",
      `const label = () => setDark(resolvedTheme === "dark"); const items = []; for (const label of renderers) { items.push(<Render render={label} />); } return <button onClick={label}>{items}</button>;`,
    ],
    [
      "a function listed as an effect's dependency",
      `useEffect(() => {}, [() => resolvedTheme === "dark"]); return null;`,
    ],
    [
      "helpers that call each other after the guard",
      `if (!mounted) return null; function first() { return resolvedTheme === "dark" ? 1 : second(); } function second() { return first(); } return <i>{second()}</i>;`,
    ],
  ])("allows %s", (_name, body) => {
    expect(inComponent(body)).toBe(0);
  });

  it("reads each function once in a deep chain of helpers", () => {
    const chain = Array.from(
      { length: 40 },
      (_, i) => `function f${i + 1}() { return f${i}() || f${i}(); }`,
    ).join("\n");
    expect(
      inComponent(
        `if (!mounted) return null; function f0() { return resolvedTheme === "dark"; } ${chain} return <i>{f40()}</i>;`,
      ),
    ).toBe(0);
  });

  it("keeps docs TSX free of ungated resolvedTheme render comparisons", () => {
    expect(scanDocsThemeHydration(path.join(ROOT, "apps/docs"))).toEqual([]);
  });
});
