import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render, screen, within } from "../../../test-utils/render";
import WorkshopTemplate from "..";
import { JOBS } from "../workshop-data";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load as never),
);

const list = () => screen.getByRole("list", { name: "Open jobs" });
const row = (name: RegExp) => within(list()).getByRole("button", { name });
const pane = () => screen.getByRole("region", { name: "Conversation" });
const details = () =>
  screen.getByRole("complementary", { name: "Job details" });
const names = () =>
  within(list())
    .getAllByRole("button")
    .map((item) => item.getAttribute("data-thread"));

describe("WorkshopTemplate", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<WorkshopTemplate />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("puts pinned and urgent jobs first and hides the archive", () => {
    render(<WorkshopTemplate />);
    expect(names()).toEqual([
      "kai-thompson",
      "chloe-bennett",
      "diego-ramos",
      "linh-nguyen",
      "ren-okada",
    ]);
  });

  it("lists and opens a job without messages", async () => {
    const user = userEvent.setup();
    const [empty, other] = JOBS;
    render(
      <WorkshopTemplate
        defaultJobId={other.id}
        jobs={[{ ...empty, messages: [] }, other]}
      />,
    );
    await user.click(row(new RegExp(empty.name)));
    expect(
      within(pane()).getByRole("textbox", { name: `Reply to ${empty.name}` }),
    ).toBeInTheDocument();
  });

  it("keeps a thread unread until it is answered", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<WorkshopTemplate onSend={onSend} />);
    await user.click(row(/Chloe Bennett/));
    expect(row(/Chloe Bennett/)).toHaveTextContent("2 unread");
    await user.type(
      screen.getByRole("textbox", { name: "Reply to Chloe Bennett" }),
      "I will check it today.{Enter}",
    );
    expect(onSend).toHaveBeenCalledWith({
      attachments: [],
      jobId: "chloe-bennett",
      text: "I will check it today.",
    });
    expect(row(/Chloe Bennett/)).not.toHaveTextContent("unread");
    expect(row(/Chloe Bennett/)).not.toHaveTextContent("Needs reply");
    expect(
      within(pane()).getByText("I will check it today."),
    ).toBeInTheDocument();
  });

  const openAssistant = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(within(details()).getByRole("tab", { name: "Assistant" }));
  const composer = () =>
    within(details()).getByRole("textbox", { name: "Ask the assistant" });

  it("flags a part that does not fit when asked in plain words", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await user.click(row(/Chloe Bennett/));
    await openAssistant(user);
    await user.type(composer(), "Will that cassette fit?{Enter}");
    expect(
      within(details()).getByText("One part does not fit"),
    ).toBeInTheDocument();
    expect(
      within(details()).getByText("Over the 36-tooth limit"),
    ).toBeInTheDocument();
  });

  it("drafts in several tones and never sends by itself", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<WorkshopTemplate onSend={onSend} />);
    await user.click(row(/Chloe Bennett/));
    await openAssistant(user);
    await user.click(
      within(details()).getByRole("button", { name: "Draft a reply" }),
    );
    expect(within(details()).getByText("Warm")).toBeInTheDocument();
    await user.click(
      within(details()).getByRole("button", { name: "Next branch" }),
    );
    expect(within(details()).getByText("Plain")).toBeInTheDocument();
    await user.click(
      within(details()).getByRole("button", { name: "Use as reply" }),
    );
    expect(
      screen.getByRole<HTMLTextAreaElement>("textbox", {
        name: "Reply to Chloe Bennett",
      }).value,
    ).toMatch(/^Hi Chloe, I can't fit the 11-42 cassette/);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("puts an approved step on the timeline", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await openAssistant(user);
    await user.type(composer(), "What next?{Enter}");
    await user.click(
      within(details()).getByRole("button", { name: /Add to the timeline/ }),
    );
    expect(
      within(pane()).getByText(/^Collect the bike today at 17:30 ·/),
    ).toBeInTheDocument();
  });

  it("says what it can do when it does not understand", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await openAssistant(user);
    await user.type(composer(), "Tell me a joke{Enter}");
    expect(details()).toHaveTextContent("I only know a few things");
  });

  it("keeps one assistant conversation per job", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await openAssistant(user);
    await user.click(
      within(details()).getByRole("button", { name: "Draft a reply" }),
    );
    await user.click(row(/Diego Ramos/));
    expect(
      within(details()).queryByRole("button", { name: "Use as reply" }),
    ).toBeNull();
    await user.click(row(/Kai Thompson/));
    expect(
      within(details()).getByRole("button", { name: "Use as reply" }),
    ).toBeInTheDocument();
  });

  it("filters by stage and clears from the empty state", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await user.click(screen.getByRole("button", { name: "Filter and sort" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Diagnosis" }),
    );
    expect(names()).toEqual(["chloe-bennett"]);
    await user.type(screen.getByRole("searchbox"), "zzz");
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(5);
  });

  it("archives from the menu and leaves a line in the timeline", async () => {
    const user = userEvent.setup();
    render(<WorkshopTemplate />);
    await user.click(row(/Ren Okada/));
    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Archive" }));
    expect(names()).not.toContain("ren-okada");
    expect(within(pane()).getByText(/^Archived ·/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Archived, 2" }));
    expect(names()).toContain("ren-okada");
  });

  it("opens the panel as a modal sheet when there is no column for it", async () => {
    const user = userEvent.setup();
    // jsdom reports a width of 0, which is the narrow layout.
    render(<WorkshopTemplate />);
    const opener = screen.getByRole("button", { name: "Job sheet" });
    await user.click(opener);
    const sheet = screen.getByRole("dialog", { name: "Job details" });
    expect(sheet).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });
});
