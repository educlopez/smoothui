import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import JobListingComponent, { type Job } from "../index";

const jobs: Job[] = [
  {
    company: "SmoothUI",
    job_description: "Build animated UIs.",
    job_time: "Full-time",
    location: "Remote",
    logo: <span>S</span>,
    remote: "Yes",
    salary: "100k",
    title: "Frontend Engineer",
  },
];

describe("JobListingComponent", () => {
  it("names the company once without reading its logo", () => {
    const { getByRole } = render(<JobListingComponent jobs={jobs} />);
    expect(getByRole("button")).toHaveAccessibleName(
      "SmoothUI Frontend Engineer / 100k Remote | Full-time",
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<JobListingComponent jobs={jobs} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
