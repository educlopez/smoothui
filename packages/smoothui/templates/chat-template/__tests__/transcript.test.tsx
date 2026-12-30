import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "../../../test-utils/render";
import ChatTemplate from "..";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load as never),
);

const REPLY = /Weekday afternoons are the soft spot/;
const ANSWER_MS = 12_000;

const answer = () => act(() => vi.advanceTimersByTimeAsync(ANSWER_MS));
const transcript = () =>
  screen
    .getByRole("textbox", { name: "Ask about the shop" })
    .closest("section");
const ask = async (
  user: ReturnType<typeof userEvent.setup>,
  question: string,
) => {
  const composer = screen.getByRole("textbox", { name: "Ask about the shop" });
  await user.type(composer, `${question}{Enter}`);
};

describe("ChatTemplate transcript", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = () =>
    userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it("lists a new chat after its first message and keeps it", async () => {
    const user = setup();
    render(<ChatTemplate />);
    await user.click(screen.getByRole("button", { name: "New chat" }));
    await ask(user, "Which store sells most?");
    await answer();

    await user.click(
      screen.getByRole("button", { name: "Stage the price change" }),
    );
    expect(transcript()).not.toHaveTextContent(REPLY);

    await user.click(
      screen.getByRole("button", { name: "Which store sells most?" }),
    );
    expect(transcript()).toHaveTextContent("Which store sells most?");
    expect(transcript()).toHaveTextContent(REPLY);
  });

  it("shows conversations that arrive after mounting", async () => {
    const user = setup();
    const { rerender } = render(<ChatTemplate conversations={[]} />);
    await ask(user, "Sent before loading");
    await answer();
    rerender(<ChatTemplate />);

    expect(
      screen.getByRole("button", { name: "Stage the price change" }),
    ).toBeInTheDocument();
    expect(transcript()).toHaveTextContent("Sent before loading");
  });

  it("starts an empty chat when a conversation already uses the next id", async () => {
    const user = setup();
    render(
      <ChatTemplate
        conversations={[
          {
            group: "Today",
            id: "new-1",
            title: "Existing",
            turns: [
              {
                from: "user",
                id: "old",
                text: "Already here",
                timestamp: "09:00",
              },
            ],
          },
        ]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "New chat" }));
    expect(transcript()).not.toHaveTextContent("Already here");
  });

  it("finishes an answer left half way", async () => {
    const user = setup();
    render(<ChatTemplate />);
    await user.click(screen.getByRole("button", { name: "New chat" }));
    await ask(user, "Left early");
    await user.click(
      screen.getByRole("button", { name: "Stage the price change" }),
    );
    await user.click(screen.getByRole("button", { name: "Left early" }));
    expect(transcript()).toHaveTextContent(REPLY);
  });

  it("answers an approval and remembers the choice", async () => {
    const user = setup();
    render(<ChatTemplate defaultConversationId="price-change" />);
    await user.click(screen.getByRole("button", { name: /Pilot first/ }));
    expect(transcript()).toHaveTextContent("Published to the two pilot stores");

    await user.click(
      screen.getByRole("button", { name: "Summer campaign banner" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Stage the price change" }),
    );
    expect(
      screen.queryByRole("button", { name: /Discard the change/ }),
    ).not.toBeInTheDocument();
  });

  it("shows Settings and Sign out only when they are wired", async () => {
    const user = setup();
    const onSignOut = vi.fn();
    const { unmount } = render(<ChatTemplate />);
    await user.click(screen.getByRole("button", { name: /Account menu/ }));
    expect(
      await screen.findByRole("menuitem", { name: "Dark mode" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Sign out" })).toBeNull();
    unmount();

    render(<ChatTemplate onSignOut={onSignOut} />);
    await user.click(screen.getByRole("button", { name: /Account menu/ }));
    const menu = await screen.findByRole("menu");
    await user.click(within(menu).getByRole("menuitem", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});
