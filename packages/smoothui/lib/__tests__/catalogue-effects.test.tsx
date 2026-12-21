import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ColourWindow from "../../components/colour-window";
import ContactCursor from "../../components/contact-cursor";
import CrystalLoupe from "../../components/crystal-loupe";
import EchoRings from "../../components/echo-rings";
import FocusCursor from "../../components/focus-cursor";
import FoldingAtlas from "../../components/folding-atlas";
import InkInvertCursor from "../../components/ink-invert-cursor";
import IonTunnel from "../../components/ion-tunnel";
import JadeCore from "../../components/jade-core";
import LagoonFloor from "../../components/lagoon-floor";
import LatchKey from "../../components/latch-key";
import LoupeCaption from "../../components/loupe-caption";
import LunarTransit from "../../components/lunar-transit";
import MailPocket from "../../components/mail-pocket";
import MercuryKnot from "../../components/mercury-knot";
import MistPines from "../../components/mist-pines";
import MixingRail from "../../components/mixing-rail";
import OrbitTypeCursor from "../../components/orbit-type-cursor";
import PaperFans from "../../components/paper-fans";
import PixelDelta from "../../components/pixel-delta";
import PixelLoupe from "../../components/pixel-loupe";
import PrismCursor from "../../components/prism-cursor";
import ProofCursor from "../../components/proof-cursor";
import PulseSeed from "../../components/pulse-seed";
import RadarTerrain from "../../components/radar-terrain";
import RainCursor from "../../components/rain-cursor";
import ReedCursor from "../../components/reed-cursor";
import RockerSwitch from "../../components/rocker-switch";
import ShutterPrint from "../../components/shutter-print";
import SignalDunes from "../../components/signal-dunes";
import SilkLoom from "../../components/silk-loom";
import SlideVault from "../../components/slide-vault";
import SolarBlinds from "../../components/solar-blinds";
import StudioDial from "../../components/studio-dial";
import SurveyCursor from "../../components/survey-cursor";
import VelvetOrbit from "../../components/velvet-orbit";
import { fireEvent, render } from "../../test-utils/render";

describe("catalogue effects", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  for (const Component of [
    LagoonFloor,
    IonTunnel,
    LunarTransit,
    SilkLoom,
    RadarTerrain,
    SolarBlinds,
    PixelDelta,
    VelvetOrbit,
    PaperFans,
    SignalDunes,
    MistPines,
    MercuryKnot,
    JadeCore,
    PulseSeed,
  ]) {
    it(`${Component.name} leaves foreground controls usable without a GPU`, () => {
      const click = vi.fn();
      const view = render(
        <Component>
          <button type="button" onClick={click}>
            Open
          </button>
        </Component>,
      );
      fireEvent.click(view.getByRole("button"));
      expect(click).toHaveBeenCalledOnce();
      expect(
        view.container.querySelector("canvas")?.parentElement,
      ).toHaveAttribute("aria-hidden", "true");
    });
  }
  for (const Component of [
    CrystalLoupe,
    RainCursor,
    PrismCursor,
    FocusCursor,
    PixelLoupe,
    ColourWindow,
    ReedCursor,
    ContactCursor,
  ]) {
    it(`${Component.name} keeps a labelled photograph without WebGL`, () => {
      const view = render(<Component alt="Ocean" src="/ocean.jpg" />);
      expect(view.getByRole("img", { name: "Ocean" })).toHaveAttribute(
        "src",
        "/ocean.jpg",
      );
    });
  }
  for (const Component of [
    SurveyCursor,
    OrbitTypeCursor,
    EchoRings,
    InkInvertCursor,
    ProofCursor,
    LoupeCaption,
  ]) {
    it(`${Component.name} leaves pointer decorations out of the accessibility tree`, () => {
      const opts = { label: "Inspect", preview: "/image.jpg" };
      const view = render(
        <Component {...opts}>
          <a href="/detail">Inspect</a>
        </Component>,
      );
      expect(view.getByRole("link")).toHaveAccessibleName("Inspect");
      expect(view.queryByRole("img")).toBeNull();
    });
  }
  for (const Component of [
    LatchKey,
    RockerSwitch,
    MailPocket,
    FoldingAtlas,
    SlideVault,
    ShutterPrint,
  ]) {
    it(`${Component.name} supports local and controlled toggles`, () => {
      const props = {
        "aria-label": "Switch",
        back: "/second.jpg",
        onPressedChange: vi.fn(),
        src: "/first.jpg",
      };
      const view = render(<Component {...props} />);
      const button = view.getByRole("button");
      fireEvent.click(button);
      expect(props.onPressedChange).toHaveBeenCalledWith(true);
      expect(button).toHaveAttribute("aria-pressed", "true");
      view.rerender(<Component {...props} pressed />);
      fireEvent.click(button);
      expect(props.onPressedChange).toHaveBeenLastCalledWith(false);
      expect(button).toHaveAttribute("aria-pressed", "true");
    });
  }
  for (const Component of [StudioDial, MixingRail]) {
    it(`${Component.name} forwards native changes and bounds`, () => {
      const onValueChange = vi.fn();
      const view = render(
        <Component
          aria-label="Volume"
          min={10}
          max={90}
          onValueChange={onValueChange}
        />,
      );
      const slider = view.getByRole("slider");
      fireEvent.change(slider, { target: { value: "82" } });
      expect(slider).toHaveValue("82");
      expect(onValueChange).toHaveBeenCalledWith(82);
    });
  }
});
