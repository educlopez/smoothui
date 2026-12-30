import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render, screen, waitFor, within } from "../../../test-utils/render";
import PitchesTemplate from "..";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load as never),
);

const list = () => screen.getByRole("list", { name: "Pitches" });
const row = (name: RegExp) => within(list()).getByRole("button", { name });
const pane = () => screen.getByRole("region", { name: "Pitch" });

describe("PitchesTemplate", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<PitchesTemplate />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("opens a pitch and marks it as read", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<PitchesTemplate onOpenPitch={onOpen} />);
    expect(screen.getByText("3 unread")).toBeInTheDocument();
    await user.click(row(/Ezra Cohen/));
    expect(onOpen).toHaveBeenCalledWith("winter-warden");
    expect(
      within(pane()).getByRole("heading", {
        name: "Eleven weeks as a hut warden",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 unread")).toBeInTheDocument();
  });

  it("filters by status and by search, and offers a way back", async () => {
    const user = userEvent.setup();
    render(<PitchesTemplate />);
    await user.click(screen.getByRole("tab", { name: /Shortlisted/ }));
    expect(within(list()).getAllByRole("listitem")).toHaveLength(2);
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No pitches match")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(within(list()).getAllByRole("listitem")).toHaveLength(2);
  });

  it("archives a selection and restores it, in order, with Undo", async () => {
    const user = userEvent.setup();
    render(<PitchesTemplate />);
    const before = within(list())
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    await user.click(screen.getByRole("checkbox", { name: /Eleven weeks/ }));
    await user.click(screen.getByRole("checkbox", { name: /Five villages/ }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Archive selected" }));
    expect(within(list()).getAllByRole("listitem")).toHaveLength(
      before.length - 2,
    );
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(
      within(list())
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(before);
  });

  it("opens the next pitch when the open one is deleted", async () => {
    const user = userEvent.setup();
    render(<PitchesTemplate />);
    await user.click(screen.getByRole("button", { name: "Delete pitch" }));
    expect(
      within(pane()).getByRole("heading", { name: /Eleven weeks/ }),
    ).toBeInTheDocument();
  });

  it("keeps a reply draft per pitch and sends it", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<PitchesTemplate onSend={onSend} />);
    await user.click(row(/Lars Bergman/));
    await user.click(screen.getByRole("button", { name: "Reply all" }));
    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Thank you both.",
    );
    await user.click(row(/Miguel Santos/));
    expect(screen.queryByRole("textbox", { name: "Message" })).toBeNull();
    await user.click(row(/Lars Bergman/));
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue(
      "Thank you both.",
    );
    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        body: "Thank you both.",
        pitchId: "measuring-ice",
        to: ["lars-bergman@example.com", "ananya-sharma@example.com"],
      }),
    );
    expect(within(pane()).getByText("Thank you both.")).toBeInTheDocument();
  });

  it("writes with AI into the reply, keeps it editable and can undo", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<PitchesTemplate onSend={onSend} />);
    await user.click(screen.getByRole("button", { name: "Reply" }));
    const field = screen.getByRole<HTMLTextAreaElement>("textbox", {
      name: "Message",
    });
    await user.type(field, "Hello");
    await user.click(screen.getByRole("button", { name: "Write with AI" }));
    await user.click(screen.getByRole("button", { name: "Commission it" }));
    expect(field.value).toContain("Yes, I want this one");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(field).toHaveValue("Hello");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("summarizes a long thread with its open points", async () => {
    const user = userEvent.setup();
    render(<PitchesTemplate />);
    expect(screen.queryByRole("button", { name: /^Summarize/ })).toBeNull();
    await user.click(row(/Ezra Cohen/));
    await user.click(
      screen.getByRole("button", { name: "Summarize 3 messages" }),
    );
    const summary = screen.getByRole("region", { name: "Summary" });
    expect(
      within(summary).getByText("Decide between one part and two"),
    ).toBeInTheDocument();
  });

  it("checks recipients before sending a new message", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<PitchesTemplate onSend={onSend} />);
    await user.click(screen.getByRole("button", { name: "Write" }));
    const dialog = await screen.findByRole("dialog", { name: "New message" });
    const to = within(dialog).getByRole("textbox", { name: "To" });
    await user.click(within(dialog).getByRole("button", { name: "Send" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Add at least one recipient.",
    );
    await user.type(to, "nobody{Enter}");
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "nobody is not an email address.",
    );
    await user.clear(to);
    await user.type(to, "ana@example.com, leo@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith(
        expect.objectContaining({ to: ["ana@example.com", "leo@example.com"] }),
      ),
    );
  });

  it("walks the rows with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<PitchesTemplate />);
    row(/Saoirse Flynn/).focus();
    await user.keyboard("{ArrowDown}");
    expect(row(/Ezra Cohen/)).toHaveFocus();
    await user.keyboard("{End}");
    expect(row(/Noah Petrov/)).toHaveFocus();
  });
});
