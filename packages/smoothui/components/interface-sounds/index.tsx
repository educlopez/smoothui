"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import {
  createSoundPlayer,
  isSoundCue,
  pickSoundVariation,
  SOUND_VARIATION_RATES,
  type SoundCollection,
  type SoundCue,
  type SoundSampleBank,
} from "./sounds";

export type { SoundCollection, SoundCue, SoundSampleBank } from "./sounds";
export {
  createSoundPlayer,
  pickSoundVariation,
  renderSoundWav,
  SOUND_COLLECTIONS,
  SOUND_CUES,
  SOUND_DETAILS,
  SOUND_VARIATION_RATES,
} from "./sounds";

type Play = (cue: SoundCue, options?: { preview?: boolean }) => void;

const Context = createContext<Play>(() => undefined);
const heard = new WeakSet<Event>();
const scopeSelector = "[data-sui-sound-scope]";
const silentSelector =
  '[data-sui-sound="off"], [inert], [aria-disabled="true"], :disabled';
const sliderSelector = 'input[type="range"], [role="slider"]';
const gestureSelector =
  '[data-sui-sound-gesture="drag"], [data-sui-sound-gesture="slide"]';
const gestureThreshold = 6;
const sliderKeys = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);
const actionable =
  'button, a[href], summary, input[type="button"], input[type="submit"], input[type="reset"], [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

export function InterfaceSoundProvider({
  children,
  enabled = false,
  collection = "studio",
  samples,
  volume = 0.55,
}: {
  children: ReactNode;
  enabled?: boolean;
  collection?: SoundCollection;
  samples?: SoundSampleBank;
  volume?: number;
}) {
  const player = useRef<ReturnType<typeof createSoundPlayer> | null>(null);
  const clips = useRef(new Map<string, HTMLAudioElement>());
  const currentClip = useRef<HTMLAudioElement>(null);
  const lastSample = useRef(Number.NEGATIVE_INFINITY);
  const lastTakes = useRef(new Map<string, number>());
  useEffect(() => () => player.current?.dispose(), []);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const bank = clips.current;
    const takes = lastTakes.current;
    if (samples && typeof Audio !== "undefined") {
      for (const src of new Set(Object.values(samples))) {
        if (bank.has(src)) {
          continue;
        }
        const clip = new Audio(src);
        clip.preload = "auto";
        bank.set(src, clip);
      }
    }
    return () => {
      currentClip.current?.pause();
      currentClip.current = null;
      bank.clear();
      takes.clear();
      player.current?.stop();
    };
  }, [enabled, samples]);
  const play = useCallback<Play>(
    (cue, { preview = false } = {}) => {
      if (!(enabled || preview) || volume <= 0) {
        return;
      }
      const src = samples?.[cue];
      let clip = src ? clips.current.get(src) : undefined;
      if (src && !clip && typeof Audio !== "undefined") {
        clip = new Audio(src);
        clips.current.set(src, clip);
      }
      if (clip) {
        const now = performance.now();
        if (now - lastSample.current < 65) {
          return;
        }
        lastSample.current = now;
        currentClip.current?.pause();
        clip.currentTime = 0;
        const take = pickSoundVariation(
          SOUND_VARIATION_RATES.length,
          lastTakes.current.get(clip.src),
        );
        lastTakes.current.set(clip.src, take);
        clip.preservesPitch = false;
        clip.playbackRate = SOUND_VARIATION_RATES[take] ?? 1;
        clip.volume = Math.min(1, volume);
        currentClip.current = clip;
        clip.play().catch(() => undefined);
        return;
      }
      player.current ??= createSoundPlayer();
      player.current.play(collection, cue, volume);
    },
    [collection, enabled, samples, volume],
  );

  return <Context.Provider value={play}>{children}</Context.Provider>;
}

export function useInterfaceSound() {
  return useContext(Context);
}

function clickCue(origin: Element): SoundCue | null {
  const explicit =
    origin.closest("[data-sui-sound]")?.getAttribute("data-sui-sound") ?? null;
  if (origin.closest(silentSelector)) {
    return null;
  }
  if (isSoundCue(explicit)) {
    return explicit;
  }
  const control = origin.closest(actionable);
  if (!control || origin.closest(sliderSelector)) {
    return null;
  }
  if (control.matches("a[href]:not([download]), summary")) {
    return "navigate";
  }
  if (
    control.matches(
      '[role="switch"], [role="checkbox"], [role="menuitemcheckbox"], [aria-pressed]:not([role="tab"])',
    )
  ) {
    const active =
      control.getAttribute("aria-checked") ??
      control.getAttribute("aria-pressed");
    return active === "true" ? "toggle-off" : "toggle-on";
  }
  if (
    control.matches(
      '[role="tab"], [role="option"], [role="radio"], [role="menuitem"], [role="menuitemradio"]',
    )
  ) {
    return "select";
  }
  return "press";
}

export function SoundScope({ children }: { children: ReactNode }) {
  const play = useInterfaceSound();
  const slider = useRef<{
    element: Element;
    pointer: number;
    value: string | null;
  } | null>(null);
  const keyStart = useRef<{ element: Element; value: string | null } | null>(
    null,
  );
  const gesture = useRef<{
    anchor: Element;
    id: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const skipClick = useRef<{ anchor: Element; until: number } | null>(null);
  const readSliderValue = (node: Element) =>
    node instanceof HTMLInputElement
      ? node.value
      : node.getAttribute("aria-valuenow");
  const getSlider = (node: Element) =>
    node.closest(sliderSelector) ??
    node
      .closest('[data-sui-sound-slider], [data-slot="slider"]')
      ?.querySelector(sliderSelector);
  const owns = (node: Element, owner: HTMLElement) =>
    node.closest(scopeSelector) === owner;
  const portal = (node: Element, owner: HTMLElement) =>
    !(owner.contains(node) || node.closest(scopeSelector));
  const passedThreshold = (
    start: { x: number; y: number },
    event: { clientX: number; clientY: number },
  ) =>
    Math.hypot(event.clientX - start.x, event.clientY - start.y) >=
    gestureThreshold;
  const hear = (event: Event, cue: SoundCue | null) => {
    if (cue && !heard.has(event)) {
      heard.add(event);
      play(cue);
    }
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Delegates events; only the descendant controls are interactive.
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Native controls retain their pointer and keyboard semantics.
    // biome-ignore lint/a11y/useKeyWithClickEvents: Native keyboard activation dispatches a click on the descendant.
    <div
      data-sui-sound-scope=""
      style={{ display: "contents" }}
      onClick={(event) => {
        // Events from React portals bubble through their owning scope even
        // when they have no DOM ancestor inside the scope.
        if (
          event.target instanceof Element &&
          portal(event.target, event.currentTarget)
        ) {
          hear(event.nativeEvent, clickCue(event.target));
        }
      }}
      onClickCapture={(event) => {
        if (
          event.target instanceof Element &&
          owns(event.target, event.currentTarget)
        ) {
          if (
            skipClick.current?.anchor.contains(event.target) &&
            event.timeStamp <= skipClick.current.until
          ) {
            return;
          }
          hear(event.nativeEvent, clickCue(event.target));
        }
      }}
      onChangeCapture={(event) => {
        const node = event.target;
        if (
          !(node instanceof Element && owns(node, event.currentTarget)) ||
          node.closest(silentSelector)
        ) {
          return;
        }
        if (
          node instanceof HTMLSelectElement ||
          (node instanceof HTMLInputElement && node.type === "radio")
        ) {
          hear(event.nativeEvent, "select");
        } else if (
          node instanceof HTMLInputElement &&
          node.type === "checkbox"
        ) {
          hear(event.nativeEvent, node.checked ? "toggle-on" : "toggle-off");
        }
      }}
      onDragStartCapture={(event) => {
        const node = event.target;
        if (
          node instanceof Element &&
          owns(node, event.currentTarget) &&
          !node.closest(silentSelector) &&
          node.closest('[draggable="true"]')
        ) {
          hear(event.nativeEvent, "drag");
        }
      }}
      onDrop={(event) => {
        const node = event.target;
        if (
          event.defaultPrevented &&
          node instanceof Element &&
          owns(node, event.currentTarget) &&
          node.closest("[data-sui-sound-drop]") &&
          !node.closest(silentSelector)
        ) {
          hear(event.nativeEvent, "drop");
        }
      }}
      onKeyDownCapture={(event) => {
        const node = event.target;
        if (
          !event.repeat &&
          sliderKeys.has(event.key) &&
          node instanceof Element &&
          owns(node, event.currentTarget) &&
          !node.closest(silentSelector)
        ) {
          const element = getSlider(node);
          if (element && !element.closest(silentSelector)) {
            keyStart.current = { element, value: readSliderValue(element) };
          }
        }
      }}
      onKeyUpCapture={(event) => {
        if (!sliderKeys.has(event.key)) {
          return;
        }
        const start = keyStart.current;
        keyStart.current = null;
        if (
          start &&
          event.target instanceof Element &&
          getSlider(event.target) === start.element &&
          readSliderValue(start.element) !== start.value
        ) {
          hear(event.nativeEvent, "slide");
        }
      }}
      onPointerDownCapture={(event) => {
        const node = event.target;
        if (
          event.button !== 0 ||
          !event.isPrimary ||
          !(node instanceof Element) ||
          !owns(node, event.currentTarget) ||
          node.closest(silentSelector)
        ) {
          return;
        }
        skipClick.current = null;
        const element = getSlider(node);
        if (element && !element.closest(silentSelector)) {
          slider.current = {
            element,
            pointer: event.pointerId,
            value: readSliderValue(element),
          };
          return;
        }
        const anchor = node.closest(gestureSelector);
        if (anchor) {
          gesture.current = {
            anchor,
            id: event.pointerId,
            moved: false,
            x: event.clientX,
            y: event.clientY,
          };
        }
      }}
      onPointerMoveCapture={(event) => {
        const start = gesture.current;
        if (
          start?.id === event.pointerId &&
          !start.moved &&
          passedThreshold(start, event)
        ) {
          start.moved = true;
          if (start.anchor.getAttribute("data-sui-sound-gesture") === "drag") {
            hear(event.nativeEvent, "drag");
          }
        }
      }}
      onPointerUpCapture={(event) => {
        const start = slider.current;
        if (start?.pointer === event.pointerId) {
          slider.current = null;
          if (readSliderValue(start.element) !== start.value) {
            hear(event.nativeEvent, "slide");
          }
        }
        const drag = gesture.current;
        if (drag?.id === event.pointerId) {
          gesture.current = null;
          if (drag.moved || passedThreshold(drag, event)) {
            skipClick.current = {
              anchor: drag.anchor,
              until: event.timeStamp + 90,
            };
            if (
              drag.anchor.getAttribute("data-sui-sound-gesture") === "slide"
            ) {
              hear(event.nativeEvent, "slide");
            }
          }
        }
      }}
      onPointerCancelCapture={(event) => {
        if (slider.current?.pointer === event.pointerId) {
          slider.current = null;
        }
        if (gesture.current?.id === event.pointerId) {
          gesture.current = null;
        }
      }}
      onBlurCapture={() => {
        keyStart.current = null;
      }}
    >
      {children}
    </div>
  );
}
