import { expect, it } from "vitest";
import { pages } from "../../content/docs/components/meta.json";
import { technologies, usesTechnology } from "../component-technologies";
import inventory from "../generated/component-technologies.json";

it("indexes every component and only known technologies", () => {
  const components = pages.filter((p) => p !== "index" && !p.startsWith("---"));
  expect(Object.keys(inventory).sort()).toEqual(components.sort());
  const ids = technologies.map((t) => t.id);
  for (const tag of new Set(Object.values(inventory).flat())) {
    expect(ids).toContain(tag);
  }
});

it("allows multiple renderers without counting a reduced-motion check as animation", () => {
  expect(usesTechnology("flex-reel", "gsap")).toBe(true);
  expect(usesTechnology("flex-reel", "motion")).toBe(false);
  expect(usesTechnology("focus-image", "motion")).toBe(true);
  expect(usesTechnology("prism-sweep-transition", "shaders")).toBe(true);
  expect(usesTechnology("prism-sweep-transition", "html-in-canvas")).toBe(true);
});
