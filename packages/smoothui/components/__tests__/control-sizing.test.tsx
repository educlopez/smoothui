import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { render, screen } from "../../test-utils/render";
import AIPromptInput from "../ai-prompt-input";
import AnimatedTags from "../animated-tags";
import AuthForm from "../auth-form";
import Badge from "../badge";
import Combobox from "../combobox";
import DigitRoll from "../digit-roll";
import DurationPicker from "../duration-picker";
import FaviconSearch from "../favicon-search";
import Field, { FieldControl } from "../field";
import FloatInput from "../float-input";
import Input from "../input";
import InputGroup from "../input-group";
import NumberField from "../number-field";
import OTPField from "../otp-field";
import Select from "../select";
import SmoothButton from "../smooth-button";
import Toggle from "../toggle";

const CONTROL = "h-(--sui-control)";

describe("single-line control geometry", () => {
  it("uses the same outer height as the primary action, not the height of its children", () => {
    const { container } = render(
      <>
        <SmoothButton variant="candy">Submit</SmoothButton>
        <Input aria-label="Domain" />
        <Field>
          <FieldControl aria-label="Address" />
        </Field>
        <FloatInput label="Username" />
        <InputGroup>
          <Input aria-label="Amount" />
        </InputGroup>
        <NumberField aria-label="Quantity" />
        <OTPField aria-label="Code" length={4} />
        <Select aria-label="Fruit" options={[]} />
        <Combobox aria-label="Language" options={[]} />
        <Toggle aria-label="Bold">B</Toggle>
        <Badge size="control">Live</Badge>
      </>,
    );
    for (const node of [
      screen.getByText("Submit").closest("button"),
      screen.getByLabelText("Domain"),
      screen.getByLabelText("Address"),
      screen.getByLabelText("Username"),
      container.querySelector('[data-slot="input-group"]'),
      container.querySelector('[data-slot="number-field-group"]'),
      container.querySelector('[data-slot="otp-field-input"]'),
      screen.getByRole("combobox", { name: "Fruit" }),
      screen.getByRole("combobox", { name: "Language" }),
      screen.getByLabelText("Bold"),
      screen.getByText("Live"),
    ]) {
      expect(node).toHaveClass(CONTROL);
    }
  });

  it("keeps the input frame around compact badges as tags move", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AnimatedTags initialTags={["react", "typescript"]} />,
    );
    const field = container.querySelector('[data-slot="tag-field"]');
    expect(field).toHaveClass(
      "min-h-(--sui-control)",
      "rounded-md",
      "border-input",
      "bg-card",
      "shadow-xs",
    );
    expect(field).toHaveTextContent("No tags selected");
    const available = screen.getByRole("button", { name: "Add react" });
    expect(available).toHaveClass(
      "h-(--sui-badge)",
      "rounded-full",
      "border-input",
    );
    available.focus();
    await user.keyboard("{Enter}");
    const selected = screen.getByRole("button", { name: "Remove react" });
    expect(field).toContainElement(selected);
    expect(selected).toHaveFocus();
    expect(selected).toHaveClass(
      "h-(--sui-badge)",
      "rounded-full",
      "bg-primary",
    );
    await user.keyboard("{Enter}");
    expect(field).toHaveTextContent("No tags selected");
    expect(screen.getByRole("button", { name: "Add react" })).toHaveFocus();
  });

  it("matches the outer field, not the inner spinbutton or icon", () => {
    render(
      <>
        <AuthForm mode="sign-in" />
        <DigitRoll label="Price" />
        <DurationPicker label="Timer" />
        <FaviconSearch results={[]} />
      </>,
    );
    for (const field of [
      screen.getByLabelText("Email"),
      screen.getByLabelText("Price").parentElement,
      screen.getByRole("group", { name: "Timer" }),
      screen.getByRole("combobox", { name: "Search websites" }),
    ]) {
      expect(field).toHaveClass(
        CONTROL,
        "rounded-md",
        "border-input",
        "bg-card",
        "shadow-xs",
      );
    }
  });

  it("keeps attachment badges compact inside a growing composer", () => {
    const { container } = render(
      <AIPromptInput attachments={[{ id: "1", name: "notes.csv" }]} />,
    );
    expect(screen.getByRole("listitem")).toHaveClass(
      "rounded-full",
      "h-(--sui-badge)",
    );
    expect(container.firstElementChild).toHaveClass(
      "border-input",
      "rounded-md",
      "bg-card",
      "shadow-xs",
    );
    expect(container.firstElementChild).not.toHaveClass(CONTROL);
  });

  it("keeps compact metadata independent and allows explicit consumer overrides", () => {
    render(
      <>
        <Badge>Active</Badge>
        <Badge size="sm">New</Badge>
        <Input aria-label="Custom" className="h-12" />
      </>,
    );
    expect(screen.getByText("Active")).toHaveClass("h-(--sui-badge)");
    expect(screen.getByText("New")).toHaveClass("h-(--sui-badge-sm)");
    expect(screen.getByLabelText("Custom")).toHaveClass("h-12");
    expect(screen.getByLabelText("Custom")).not.toHaveClass(CONTROL);
  });
});
