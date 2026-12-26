import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import MusicToggle from "../index";

describe("MusicToggle", () => {
  it("announces percentages and offers a slider only when seeking is possible", () => {
    const { getByRole, queryByRole, rerender } = render(
      <MusicToggle progress={0.35} />,
    );
    expect(queryByRole("slider")).toBeNull();
    expect(getByRole("progressbar")).toHaveAttribute("aria-valuetext", "35%");
    rerender(<MusicToggle onSeek={() => undefined} progress={0.35} />);
    const slider = getByRole("slider", { name: "Seek track" });
    expect(slider).toHaveAttribute("aria-valuenow", "35");
    expect(slider).toHaveAttribute("aria-valuetext", "35%");
  });

  it("renders playing with a track source without throwing", () => {
    const { container } = render(
      <MusicToggle
        artist="Test Artist"
        playing
        progress={0.4}
        src="/audio/track.mp3"
        title="Test Track"
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<MusicToggle />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
