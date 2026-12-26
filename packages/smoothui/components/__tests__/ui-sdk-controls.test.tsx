import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import CheckboxGroup, {
  CheckboxGroupItem,
} from "../checkbox-group/checkbox-group.ui-sdk";
import Command, {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../command/command.ui-sdk";
import MagneticButton from "../magnetic-button/magnetic-button.ui-sdk";
import NavigationMenu, {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "../navigation-menu/navigation-menu.ui-sdk";
import NumberField from "../number-field/number-field.ui-sdk";
import OTPField from "../otp-field/otp-field.ui-sdk";
import Select from "../select/select.ui-sdk";
import Switch from "../switch/switch.ui-sdk";
import { toast, toastManager } from "../toast/toast.ui-sdk";

describe("UI SDK control adapters", () => {
  it("shows a placeholder when the controlled select is cleared", () => {
    const options = [{ label: "Apple", value: "apple" }];
    const { rerender } = render(
      <Select options={options} placeholder="Choose a fruit" value="apple" />,
    );
    expect(screen.getByRole("combobox")).toHaveTextContent("Apple");
    rerender(
      <Select options={options} placeholder="Choose a fruit" value="" />,
    );
    expect(screen.getByRole("combobox")).toHaveTextContent("Choose a fruit");
  });

  it("uses the SDK root for read-only and required number-field semantics", () => {
    const changed = vi.fn();
    render(
      <>
        <NumberField
          defaultValue={5}
          label="Count"
          onValueChange={changed}
          readOnly
        />
        <NumberField label="Seats" required />
      </>,
    );
    const count = screen.getByRole("textbox", { name: "Count" });
    const [increment] = screen.getAllByRole("button", { name: "Increment" });
    expect(count).toHaveAttribute("readonly");
    expect(increment).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(increment);
    fireEvent.keyDown(count, { key: "ArrowUp" });
    expect(count).toHaveValue("5");
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Seats" })).toBeRequired();
  });

  it("submits SDK controls to a non-ancestor form", () => {
    render(
      <>
        <form aria-label="Settings" id="settings" />
        <Switch
          aria-label="Alerts"
          defaultChecked
          form="settings"
          name="alerts"
          value="enabled"
        />
        <NumberField
          defaultValue={5}
          form="settings"
          label="Seats"
          name="seats"
        />
      </>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", {
      name: "Settings",
    });
    expect(new FormData(form).get("alerts")).toBe("enabled");
    expect(new FormData(form).get("seats")).toBe("5");
  });

  it("puts the checkbox group item ref and error description on its button", () => {
    const ref = createRef<HTMLButtonElement>();
    const onBlur = vi.fn();
    render(
      <>
        <p id="choice-error">Choose an option.</p>
        <CheckboxGroup>
          <CheckboxGroupItem
            aria-describedby="choice-error"
            onBlur={onBlur}
            ref={ref}
            value="first"
          >
            First
          </CheckboxGroupItem>
        </CheckboxGroup>
      </>,
    );
    const checkbox = screen.getByRole("checkbox", { name: "First" });
    expect(ref.current).toBe(checkbox);
    expect(checkbox).toHaveAccessibleDescription("Choose an option.");
    fireEvent.blur(checkbox);
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it("binds the OTP and number-field registration props to actual text inputs", () => {
    const otpRef = createRef<HTMLInputElement>();
    const numberRef = createRef<HTMLInputElement>();
    const otpBlur = vi.fn();
    const numberBlur = vi.fn();
    render(
      <>
        <p id="code-error">Try a new value.</p>
        <OTPField
          aria-describedby="code-error"
          label="Code"
          onBlur={otpBlur}
          ref={otpRef}
        />
        <NumberField
          aria-describedby="code-error"
          defaultValue={5}
          label="Count"
          onBlur={numberBlur}
          ref={numberRef}
        />
      </>,
    );
    const code = screen.getByRole("textbox", { name: "Code" });
    const count = screen.getByRole("textbox", { name: "Count" });
    expect(otpRef.current).toBe(code);
    expect(numberRef.current).toBe(count);
    expect(code).toHaveAccessibleDescription("Try a new value.");
    expect(count).toHaveAccessibleDescription("Try a new value.");
    fireEvent.blur(code);
    fireEvent.blur(count);
    expect(otpBlur).toHaveBeenCalledOnce();
    expect(numberBlur).toHaveBeenCalledOnce();
  });

  it("keeps the Magnetic Button ref and combines child and consumer actions", () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const childClick = vi.fn();
    render(
      <MagneticButton
        aria-label="Save changes"
        asChild
        onClick={onClick}
        ref={ref}
      >
        <button onClick={childClick} type="button">
          Save
        </button>
      </MagneticButton>,
    );
    const button = screen.getByRole("button", { name: "Save changes" });
    expect(ref.current).toBe(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(childClick).toHaveBeenCalledOnce();
  });

  it("preserves omitted toast fields in a title-only update", () => {
    const id = toast.success("Saved", {
      description: "Account settings",
      timeout: 0,
    });
    try {
      toast.update(id, { title: "Changes saved" });
      expect(
        toastManager.toasts().find((item) => item.id === id),
      ).toMatchObject({
        description: "Account settings",
        title: "Changes saved",
        type: "success",
      });
    } finally {
      toast.close(id);
    }
  });

  it("renders CommandGroup headings as visible group labels", () => {
    render(
      <Command>
        <CommandInput aria-label="Type a command" />
        <CommandList>
          <CommandEmpty>No results</CommandEmpty>
          <CommandGroup heading="Suggestions">
            <CommandItem value="calendar">Calendar</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>,
    );

    const group = screen.getByRole("group", { name: "Suggestions" });
    const heading = group.querySelector('[data-slot="command-group-label"]');
    expect(document.querySelector('[data-slot="command-empty"]')).toHaveClass(
      "empty:hidden",
    );
    expect(heading).toHaveTextContent("Suggestions");
    expect(group).not.toHaveAttribute("heading");
  });

  it("renders NavigationMenu trigger without leading whitespace and styles the viewport as an overlay surface", () => {
    render(
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem value="product">
            <NavigationMenuTrigger>Product</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#docs">Docs</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
        <NavigationMenuViewport />
      </NavigationMenu>,
    );

    const trigger = screen.getByRole("button", { name: "Product" });
    expect(trigger.textContent).toBe("Product");

    fireEvent.click(trigger);
    const viewport = document.querySelector(
      '[data-slot="navigation-menu-viewport"]',
    );
    expect(viewport).not.toBeNull();
    expect(viewport?.className).toContain("overlay-surface");
    expect(viewport?.className).toContain("bg-popover");
    expect(viewport?.className).toContain("text-popover-foreground");
  });
});
