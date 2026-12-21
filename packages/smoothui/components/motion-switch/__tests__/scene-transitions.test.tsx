import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  KeepsakeTransition,
  keepsakeEffects,
  PhotoTransition,
  photoEffects,
  StackTransition,
  SymbolTransition,
  stackEffects,
  symbolEffects,
  TypeTransition,
  typeEffects,
} from "..";

describe("two-state transitions", () => {
  it.each(keepsakeEffects)(
    "renders both resting positions of %s without client-only markup",
    (effect) => {
      const view = (active: boolean) =>
        renderToStaticMarkup(
          <KeepsakeTransition
            active={active}
            src="/art.webp"
            alt="Cover"
            effect={effect}
            caption="Album"
          />,
        );
      expect(view(false)).not.toBe(view(true));
      expect(view(true)).toContain("/art.webp");
    },
  );
  it.each(Object.keys(photoEffects) as (keyof typeof photoEffects)[])(
    "preserves the photo frame and tile count for %s",
    (effect) => {
      const [x, y] = photoEffects[effect];
      const { container } = render(
        <PhotoTransition
          active={false}
          effect={effect}
          first="/dawn.webp"
          second="/dusk.webp"
          alt="Dawn"
        />,
      );
      expect(screen.getByRole("img", { name: "Dawn" }).children).toHaveLength(
        1 + x * y,
      );
      expect(container.innerHTML).toContain("/dusk.webp");
    },
  );
  it.each(typeEffects)(
    "keeps one accessible string and one glyph per grapheme for %s",
    (effect) => {
      const view = (active: boolean) => (
        <TypeTransition
          active={active}
          first={"e\u0301"}
          second="OK"
          effect={effect}
        />
      );
      const { container, rerender } = render(view(false));
      const text = container.querySelector(".sr-only");
      expect(text?.textContent).toBe("e\u0301");
      expect(container.querySelector("[aria-hidden]")?.children).toHaveLength(
        1,
      );
      rerender(view(true));
      expect(text?.textContent).toBe("OK");
      rerender(view(false));
      expect(text?.textContent).toBe("e\u0301");
    },
  );
  it.each(symbolEffects)(
    "keeps %s decorative and does not play an accent on mount",
    (effect) => {
      const { container } = render(
        <SymbolTransition active first="A" second="B" effect={effect} />,
      );
      expect(container.firstElementChild).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(container.firstElementChild?.children).toHaveLength(2);
      expect(screen.getByText("A")).toHaveAttribute("inert");
    },
  );
  it.each(stackEffects)("retains layer identity when %s reverses", (effect) => {
    const view = (active: boolean) => (
      <StackTransition
        active={active}
        items={["one", "two", "three"]}
        effect={effect}
        label="Collection"
      />
    );
    const { rerender } = render(view(false));
    const first = screen.getByText("one");
    rerender(view(true));
    rerender(view(false));
    expect(screen.getByText("one")).toBe(first);
    expect(
      screen.getByRole("img", { name: "Collection" }).children,
    ).toHaveLength(3);
  });
});
