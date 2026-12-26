import type { Tweet } from "react-tweet/api";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import {
  SmoothTweet,
  TweetCard,
  TweetNotFound,
  TweetSkeleton,
  truncate,
} from "../index";

const baseTweet: Tweet = {
  __typename: "Tweet",
  conversation_count: 2,
  created_at: "Mon Jan 01 00:00:00 +0000 2024",
  display_text_range: [0, 12],
  edit_control: {
    edit_tweet_ids: ["1234567890"],
    editable_until_msecs: "0",
    edits_remaining: "0",
    is_edit_eligible: false,
  },
  entities: {
    hashtags: [],
    symbols: [],
    urls: [],
    user_mentions: [],
  },
  favorite_count: 10,
  id_str: "1234567890",
  isEdited: false,
  isStaleEdit: false,
  lang: "en",
  news_action_type: "conversation",
  text: "Hello world!",
  user: {
    id_str: "1",
    is_blue_verified: false,
    name: "Ada Lovelace",
    profile_image_shape: "Circle",
    profile_image_url_https: "https://example.com/avatar.jpg",
    screen_name: "adalovelace",
    verified: false,
  },
};

describe("truncate", () => {
  it("returns the original string when shorter than the limit", () => {
    expect(truncate("short", 10)).toBe("short");
  });

  it("truncates and appends an ellipsis when longer than the limit", () => {
    expect(truncate("a very long screen name", 10)).toBe("a very ...");
  });

  it("returns null as-is", () => {
    expect(truncate(null, 10)).toBeNull();
  });
});

describe("TweetSkeleton", () => {
  it("renders the skeleton placeholders", () => {
    const { container } = render(<TweetSkeleton />);
    expect(container.querySelectorAll(".bg-muted").length).toBe(3);
  });
});

describe("TweetNotFound", () => {
  it("renders a not found message", () => {
    const { getByText } = render(<TweetNotFound />);
    expect(getByText("Tweet not found")).toBeInTheDocument();
  });
});

describe("SmoothTweet", () => {
  it("renders the tweet author and text", () => {
    const { getByText } = render(<SmoothTweet tweet={baseTweet} />);
    expect(getByText("Ada Lovelace")).toBeInTheDocument();
    expect(getByText("@adalovelace")).toBeInTheDocument();
    expect(getByText("Hello world!")).toBeInTheDocument();
    expect(getByText("A").closest("a")).toHaveAccessibleName(
      "View @adalovelace profile",
    );
  });

  it("positions the user info at the top when requested", () => {
    const { container } = render(
      <SmoothTweet tweet={baseTweet} userInfoPosition="top" />,
    );
    const article = container.querySelector("article");
    expect(article?.firstElementChild).toHaveTextContent("Ada Lovelace");
  });

  it("normalizes missing entities instead of crashing", () => {
    const tweetWithoutEntities = {
      ...baseTweet,
      entities: undefined,
    } as unknown as Tweet;
    const { getByText } = render(<SmoothTweet tweet={tweetWithoutEntities} />);
    expect(getByText("Hello world!")).toBeInTheDocument();
  });

  it("offers a native external link for keyboard and touch users", () => {
    const { getByRole } = render(<SmoothTweet tweet={baseTweet} />);
    const link = getByRole("link", { name: "Open tweet in new tab" });
    expect(link).toHaveAttribute(
      "href",
      "https://x.com/adalovelace/status/1234567890",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<SmoothTweet tweet={baseTweet} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

// TweetCard is an async React Server Component (react-tweet); it cannot be
// rendered in jsdom, so this is an import-level smoke test.
describe("TweetCard", () => {
  it("exports a component function", () => {
    expect(typeof TweetCard).toBe("function");
  });
});
