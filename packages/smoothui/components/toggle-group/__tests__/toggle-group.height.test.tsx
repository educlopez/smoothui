import { describe, expect, it } from "vitest";
import { render } from "../../../test-utils/render";
import { ToggleGroupItem, ToggleGroupRoot } from "../toggle-group.base";

describe("ToggleGroup (Base) item height", () => {
  it("subtracts the group padding from the standalone Toggle height", () => {
    render(
      <ToggleGroupRoot aria-label="Alignment" defaultValue={["left"]}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
      </ToggleGroupRoot>,
    );
    const item = document.querySelector("button");
    expect(item).not.toBeNull();
    const classes = item?.className.split(" ") ?? [];
    expect(classes).toContain("h-[calc(var(--sui-control)-0.5rem)]");
    expect(classes).not.toContain("h-(--sui-control)");
  });
});
