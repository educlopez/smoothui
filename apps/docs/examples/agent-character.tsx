"use client";

import AgentCharacter, {
  AGENT_CHARACTER_ACCESSORIES,
  AGENT_CHARACTER_BODIES,
  AGENT_CHARACTER_PALETTES,
  type AgentCharacterAccessory,
  type AgentCharacterBody,
  type AgentCharacterConfig,
  type AgentCharacterPalette,
  AgentCharacterPicker,
  type AgentCharacterPickerOption,
  type AgentCharacterState,
  getAgentCharacter,
} from "@repo/smoothui/components/agent-character";
import Input from "@repo/smoothui/components/input";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

const CAST: (AgentCharacterPickerOption & AgentCharacterConfig)[] = [
  {
    accessory: "none",
    body: "smoothui",
    label: "SmoothUI",
    palette: "smoothui",
    value: "smoothui",
  },
  {
    accessory: "none",
    body: "pebble",
    label: "Mochi",
    palette: "coral",
    value: "mochi",
  },
  {
    accessory: "none",
    body: "burst",
    label: "Urchin",
    palette: "lime",
    value: "urchin",
  },
  {
    accessory: "scarf",
    body: "egg",
    label: "Misty",
    palette: "ocean",
    value: "misty",
  },
  {
    accessory: "wings",
    body: "orb",
    label: "Lila",
    palette: "violet",
    value: "lila",
  },
  {
    accessory: "horns",
    body: "gumdrop",
    label: "Cinder",
    palette: "ember",
    value: "cinder",
  },
  {
    accessory: "bow-tie",
    body: "capsule",
    label: "Winston",
    palette: "mint",
    value: "winston",
  },
  {
    accessory: "party-hat",
    body: "cookie",
    label: "Crumb",
    palette: "sun",
    value: "crumb",
  },
  {
    accessory: "halo",
    body: "onigiri",
    label: "Nimbus",
    palette: "ice",
    value: "nimbus",
  },
  {
    accessory: "none",
    body: "bean",
    label: "Pip",
    palette: "indigo",
    value: "pip",
  },
];

const STATES: AgentCharacterState[] = [
  "idle",
  "thinking",
  "speaking",
  "sleeping",
];

const toOptions = (values: readonly string[]) =>
  values.map((value) => ({
    label:
      value === "smoothui"
        ? "SmoothUI"
        : value.charAt(0).toUpperCase() + value.slice(1).replace("-", " "),
    value,
  }));

const BODY_OPTIONS = toOptions(["smoothui", ...AGENT_CHARACTER_BODIES]);
const PALETTE_OPTIONS = toOptions(["smoothui", ...AGENT_CHARACTER_PALETTES]);
const ACCESSORY_OPTIONS = toOptions(AGENT_CHARACTER_ACCESSORIES);
const STATE_OPTIONS = toOptions(STATES);

const AgentCharacterDemo = () => {
  const [name, setName] = useState("SmoothUI");
  const [chosen, setChosen] = useState<string | null>("smoothui");
  const [look, setLook] = useState(() => getAgentCharacter("SmoothUI"));
  const [state, setState] = useState<AgentCharacterState>("idle");

  const customize = (change: Partial<AgentCharacterConfig>) => {
    setChosen(null);
    setLook((current) => ({ ...current, ...change }));
  };

  return (
    <div className="flex min-h-[var(--demo-stage-height,28rem)] w-full items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-5">
        <div data-character-hero="">
          <AgentCharacter
            seed={name || "Agent"}
            size={208}
            state={state}
            {...look}
          />
        </div>
        <Input
          aria-label="Agent name"
          autoComplete="off"
          className="text-center"
          maxLength={32}
          onChange={(event) => {
            setName(event.target.value);
            setChosen(null);
            setLook(getAgentCharacter(event.target.value));
          }}
          spellCheck={false}
          value={name}
        />
        <AgentCharacterPicker
          className="w-full"
          onValueChange={(value) => {
            const option = CAST.find((entry) => entry.value === value);
            if (option) {
              const { accessory, body, label, palette } = option;
              setChosen(value);
              setName(label);
              setLook({ accessory, body, palette });
            }
          }}
          options={CAST}
          size={60}
          value={chosen}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="State"
          onValueChange={(value) => setState(value as AgentCharacterState)}
          options={STATE_OPTIONS}
          value={state}
        />
        <DemoOptionSelect
          label="Body"
          onValueChange={(value) =>
            customize({ body: value as AgentCharacterBody })
          }
          options={BODY_OPTIONS}
          value={look.body}
        />
        <DemoOptionSelect
          label="Palette"
          onValueChange={(value) =>
            customize({ palette: value as AgentCharacterPalette })
          }
          options={PALETTE_OPTIONS}
          value={look.palette}
        />
        <DemoOptionSelect
          disabled={look.body === "smoothui"}
          label="Accessory"
          onValueChange={(value) =>
            customize({ accessory: value as AgentCharacterAccessory })
          }
          options={ACCESSORY_OPTIONS}
          value={look.body === "smoothui" ? "none" : look.accessory}
        />
      </DemoOptionsPanel>
    </div>
  );
};

export default AgentCharacterDemo;
