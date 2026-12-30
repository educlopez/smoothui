import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import AgentCharacter, {
  AGENT_CHARACTER_ACCESSORIES,
  AGENT_CHARACTER_BODIES,
  AgentCharacterPicker,
  getAgentCharacter,
} from "../index";

const OPTIONS = [
  { label: "Mochi", value: "mochi" },
  { label: "Misty", value: "misty" },
];

const names = Array.from({ length: 4000 }, (_, index) => `agent-${index}`);

describe("getAgentCharacter", () => {
  it("gives a name the same character, ignoring case and outer spaces", () => {
    expect(getAgentCharacter(" Claude ")).toEqual(getAgentCharacter("claude"));
  });

  it("reaches every body and accessory", () => {
    const looks = names.map(getAgentCharacter);
    expect(new Set(looks.map((look) => look.body)).size).toBe(
      AGENT_CHARACTER_BODIES.length,
    );
    expect(new Set(looks.map((look) => look.accessory)).size).toBe(
      AGENT_CHARACTER_ACCESSORIES.length,
    );
  });

  it("reserves the cup for SmoothUI", () => {
    expect(getAgentCharacter("SmoothUI").body).toBe("smoothui");
    expect(
      names.some((name) => getAgentCharacter(name).body === "smoothui"),
    ).toBe(false);
  });
});

describe("AgentCharacter", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<AgentCharacter seed="Claude" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("is an image named after the seed", () => {
    render(<AgentCharacter seed="Claude" state="thinking" />);
    const image = screen.getByRole("img", { name: "Claude" });
    expect(image).toHaveAttribute("data-state", "thinking");
  });

  it("draws every combination with finite geometry", () => {
    for (const body of AGENT_CHARACTER_BODIES) {
      for (const accessory of AGENT_CHARACTER_ACCESSORIES) {
        const { container, unmount } = render(
          <AgentCharacter accessory={accessory} body={body} seed="x" />,
        );
        expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
        unmount();
      }
    }
  });

  it("does not repeat ids between two characters", () => {
    const { container } = render(
      <>
        <AgentCharacter accessory="wings" seed="a" />
        <AgentCharacter accessory="wings" seed="a" />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("drops the glow at small sizes", () => {
    const { container } = render(<AgentCharacter seed="a" size={24} />);
    expect(container.querySelector('[data-part="glow"]')).toBeNull();
  });

  it("pops on change, not on first paint", () => {
    const { container, rerender } = render(<AgentCharacter seed="Claude" />);
    const pop = () => container.querySelector('[data-part="pop"]');
    expect(pop()).not.toHaveAttribute("data-changed");
    rerender(<AgentCharacter seed="SmoothUI" />);
    expect(pop()).toHaveAttribute("data-changed");
  });
});

const resetForm = (container: HTMLElement) =>
  act(async () => {
    container.querySelector("form")?.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe("AgentCharacterPicker", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<AgentCharacterPicker options={OPTIONS} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("keeps its own selection when the consumer only listens", () => {
    const onValueChange = vi.fn();
    render(
      <AgentCharacterPicker onValueChange={onValueChange} options={OPTIONS} />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    expect(onValueChange).toHaveBeenCalledWith("misty");
    expect(screen.getByRole("radio", { name: "Misty" })).toBeChecked();
  });

  it("returns to the default when its form resets", async () => {
    const { container, rerender } = render(
      <form>
        <AgentCharacterPicker defaultValue="mochi" options={OPTIONS} />
      </form>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    await resetForm(container);
    rerender(
      <form>
        <AgentCharacterPicker
          defaultValue="mochi"
          options={OPTIONS}
          size={48}
        />
      </form>,
    );
    expect(screen.getByRole("radio", { name: "Mochi" })).toBeChecked();
  });

  it("keeps the selection when the form cancels the reset", async () => {
    const { container } = render(
      <form onReset={(event) => event.preventDefault()}>
        <AgentCharacterPicker defaultValue="mochi" options={OPTIONS} />
      </form>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    await resetForm(container);
    expect(screen.getByRole("radio", { name: "Misty" })).toBeChecked();
  });

  it("resets to the latest default, in the state and in the form data", async () => {
    const view = (defaultValue: string) => (
      <form>
        <AgentCharacterPicker
          defaultValue={defaultValue}
          name="character"
          options={OPTIONS}
        />
      </form>
    );
    const { container, rerender } = render(view("mochi"));
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    rerender(view("misty"));
    await resetForm(container);
    const form = container.querySelector("form") as HTMLFormElement;
    expect(screen.getByRole("radio", { name: "Misty" })).toBeChecked();
    expect(new FormData(form).get("character")).toBe("misty");
  });

  it("follows a form that mounts after the picker", async () => {
    const view = (withForm: boolean) => (
      <>
        <AgentCharacterPicker
          defaultValue="mochi"
          form="agent"
          options={OPTIONS}
        />
        {withForm ? <form id="agent" /> : null}
      </>
    );
    const { container, rerender } = render(view(false));
    rerender(view(true));
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    await resetForm(container);
    rerender(view(true));
    expect(screen.getByRole("radio", { name: "Mochi" })).toBeChecked();
  });

  it("keeps an accepted reset when a later one is cancelled, and the focus", async () => {
    let cancel = false;
    const view = (size: number) => (
      <form onReset={(event) => cancel && event.preventDefault()}>
        <AgentCharacterPicker
          defaultValue="mochi"
          options={OPTIONS}
          size={size}
        />
      </form>
    );
    const { container, rerender } = render(view(64));
    const misty = screen.getByRole("radio", { name: "Misty" });
    fireEvent.click(misty);
    misty.focus();
    container.querySelector("form")?.reset();
    cancel = true;
    await resetForm(container);
    rerender(view(48));
    expect(screen.getByRole("radio", { name: "Mochi" })).toBeChecked();
    expect(misty).toHaveFocus();
  });

  it("follows a reset inside a shadow root", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const container = shadow.appendChild(document.createElement("div"));
    const view = (size: number) => (
      <form>
        <AgentCharacterPicker
          defaultValue="mochi"
          options={OPTIONS}
          size={size}
        />
      </form>
    );
    const { rerender } = render(view(64), { container });
    const radio = (value: string) =>
      container.querySelector(`[value="${value}"]`) as HTMLInputElement;
    fireEvent.click(radio("misty"));
    await resetForm(container);
    rerender(view(48));
    expect(radio("mochi").checked).toBe(true);
    host.remove();
  });

  it("submits with a form it sits outside of", () => {
    const { container } = render(
      <>
        <form id="agent" />
        <AgentCharacterPicker
          defaultValue="misty"
          form="agent"
          name="character"
          options={OPTIONS}
        />
      </>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("character")).toBe("misty");
  });

  it("follows a controlled value", () => {
    render(<AgentCharacterPicker options={OPTIONS} value="mochi" />);
    fireEvent.click(screen.getByRole("radio", { name: "Misty" }));
    expect(screen.getByRole("radio", { name: "Mochi" })).toBeChecked();
  });
});
