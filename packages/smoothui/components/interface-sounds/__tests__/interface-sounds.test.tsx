import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  InterfaceSoundProvider,
  pickSoundVariation,
  SoundScope,
  useInterfaceSound,
} from "..";

const samples = {
  drag: "/drag.wav",
  drop: "/drop.wav",
  navigate: "/navigate.wav",
  press: "/press.wav",
  select: "/select.wav",
  slide: "/slide.wav",
  success: "/success.wav",
  "toggle-off": "/off.wav",
  "toggle-on": "/on.wav",
};

function Preview() {
  const play = useInterfaceSound();
  return (
    <button
      data-sui-sound="off"
      onClick={() => play("success", { preview: true })}
      type="button"
    >
      Audition
    </button>
  );
}

describe("interface sound scopes", () => {
  const heard: Array<{ rate: number; src: string }> = [];

  beforeEach(() => {
    heard.length = 0;
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      now += 80;
      return now;
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(
      () => undefined,
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      heard.push({ rate: this.playbackRate, src: new URL(this.src).pathname });
      return Promise.resolve();
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("stays quiet until enabled while still allowing an explicit audition", () => {
    const { rerender } = render(
      <InterfaceSoundProvider samples={samples}>
        <SoundScope>
          <button type="button">Action</button>
          <Preview />
        </SoundScope>
      </InterfaceSoundProvider>,
    );
    fireEvent.click(screen.getByText("Action"));
    expect(heard).toHaveLength(0);
    fireEvent.click(screen.getByText("Audition"));
    expect(heard.map(({ src }) => src)).toEqual(["/success.wav"]);

    rerender(
      <InterfaceSoundProvider enabled samples={samples}>
        <SoundScope>
          <button type="button">Action</button>
        </SoundScope>
      </InterfaceSoundProvider>,
    );
    fireEvent.click(screen.getByText("Action"));
    fireEvent.click(screen.getByText("Action"));
    expect(heard.map(({ src }) => src)).toEqual([
      "/success.wav",
      "/press.wav",
      "/press.wav",
    ]);
    expect(heard[1]?.rate).not.toBe(heard[2]?.rate);
  });

  it("classifies semantic controls and does not play nested or portal events twice", () => {
    render(
      <InterfaceSoundProvider enabled samples={samples}>
        <SoundScope>
          <SoundScope>
            <a href="#destination">Navigate</a>
            <button type="button" aria-pressed="false">
              On
            </button>
            <button type="button" aria-pressed="true">
              Off
            </button>
            <button type="button" data-sui-sound="success">
              Confirm
            </button>
            <button type="button" disabled>
              Disabled
            </button>
            <div data-sui-sound="off">
              <button type="button">Silent</button>
            </div>
            <select aria-label="Collection">
              <option value="one">One</option>
              <option value="two">Two</option>
            </select>
            {createPortal(<button type="button">Portal</button>, document.body)}
          </SoundScope>
        </SoundScope>
      </InterfaceSoundProvider>,
    );

    for (const name of [
      "Navigate",
      "On",
      "Off",
      "Confirm",
      "Disabled",
      "Silent",
      "Portal",
    ]) {
      fireEvent.click(screen.getByText(name));
    }
    fireEvent.change(screen.getByLabelText("Collection"), {
      target: { value: "two" },
    });
    expect(heard.map(({ src }) => src)).toEqual([
      "/navigate.wav",
      "/on.wav",
      "/off.wav",
      "/success.wav",
      "/press.wav",
      "/select.wav",
    ]);
  });

  it("only plays slide cues for committed value changes", () => {
    render(
      <InterfaceSoundProvider enabled samples={samples}>
        <SoundScope>
          <input defaultValue="40" type="range" aria-label="Level" />
        </SoundScope>
      </InterfaceSoundProvider>,
    );
    const control = screen.getByRole<HTMLInputElement>("slider", {
      name: "Level",
    });
    fireEvent.keyDown(control, { key: "ArrowRight" });
    fireEvent.keyUp(control, { key: "ArrowRight" });
    expect(heard).toHaveLength(0);

    fireEvent.keyDown(control, { key: "ArrowRight" });
    control.value = "41";
    fireEvent.keyUp(control, { key: "ArrowRight" });
    expect(heard.map(({ src }) => src)).toEqual(["/slide.wav"]);

    fireEvent.pointerDown(control, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
    });
    control.value = "54";
    fireEvent.pointerCancel(control, { pointerId: 1 });
    fireEvent.pointerUp(control, { pointerId: 1 });
    expect(heard).toHaveLength(1);
    fireEvent.pointerDown(control, {
      button: 0,
      isPrimary: true,
      pointerId: 2,
    });
    control.value = "65";
    fireEvent.pointerUp(control, { pointerId: 2 });
    expect(heard.map(({ src }) => src)).toEqual(["/slide.wav", "/slide.wav"]);
  });

  it("plays custom drags after a movement threshold and only opts into accepted drops", () => {
    render(
      <InterfaceSoundProvider enabled samples={samples}>
        <SoundScope>
          <button type="button" data-sui-sound-gesture="drag">
            Move
          </button>
          <button
            type="button"
            data-sui-sound-drop=""
            onDrop={(event) => event.preventDefault()}
          >
            Accept
          </button>
        </SoundScope>
      </InterfaceSoundProvider>,
    );
    const node = screen.getByText("Move");
    fireEvent.pointerDown(node, {
      button: 0,
      clientX: 0,
      clientY: 0,
      isPrimary: true,
      pointerId: 4,
    });
    fireEvent.pointerMove(node, { clientX: 2, clientY: 0, pointerId: 4 });
    expect(heard).toHaveLength(0);
    fireEvent.pointerMove(node, { clientX: 9, clientY: 0, pointerId: 4 });
    fireEvent.pointerMove(node, { clientX: 12, clientY: 0, pointerId: 4 });
    fireEvent.pointerUp(node, { clientX: 12, clientY: 0, pointerId: 4 });
    fireEvent.drop(node);
    fireEvent.drop(screen.getByText("Accept"));
    expect(heard.map(({ src }) => src)).toEqual(["/drag.wav", "/drop.wav"]);
  });

  it("avoids the previous take whenever there is a choice", () => {
    expect(pickSoundVariation(1, 0)).toBe(0);
    for (let previous = 0; previous < 3; previous += 1) {
      expect(pickSoundVariation(3, previous)).not.toBe(previous);
    }
  });
});
