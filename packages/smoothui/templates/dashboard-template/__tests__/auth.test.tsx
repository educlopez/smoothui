import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "../../../test-utils/render";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

const advance = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

const fillCredentials = (email: string, password: string) => {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: password },
  });
};

/** Submits the form that holds the field with this label. */
const submitForm = (fieldLabel: string) => {
  const form = screen.getByLabelText(fieldLabel).closest("form");
  if (!form) {
    throw new Error("submit button has no form");
  }
  fireEvent.submit(form);
};

describe("DashboardTemplate auth: sign in", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects a short password, then signs in and lands on the overview", async () => {
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="sign-in"
        onScreenChange={onScreenChange}
      />,
    );

    expect(screen.getByText("© 2026 SmoothUI. Demo data.")).toBeInTheDocument();
    fillCredentials("ada@example.com", "short");
    submitForm("Email");

    expect(screen.getByRole("status")).toHaveTextContent("Submitting…");
    expect(screen.getByLabelText("Email")).toBeDisabled();

    await advance(1100);
    expect(
      screen.getByText(
        "That email and password don't match. Try again or reset your password.",
      ),
    ).toBeInTheDocument();

    fillCredentials("ada@example.com", "long-enough-password");
    submitForm("Email");
    await advance(1100);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Success. You're signed in.",
    );
    expect(onScreenChange).not.toHaveBeenCalledWith("overview");

    await advance(700);
    expect(onScreenChange).toHaveBeenLastCalledWith("overview");
    expect(
      screen.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeInTheDocument();
  });

  it("sends a magic link without a password", async () => {
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="sign-in"
        onScreenChange={onScreenChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Send a magic link instead" }),
    );
    await advance(1800);
    expect(onScreenChange).toHaveBeenCalledWith("overview");
  });

  it("switches to sign up and rejects a short password there", async () => {
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="sign-in"
        onScreenChange={onScreenChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-up");
    await advance(500);

    expect(
      screen.getByText(/By creating an account you agree/),
    ).toBeInTheDocument();
    fillCredentials("ada@example.com", "abc");
    submitForm("Email");
    await advance(1100);
    expect(
      screen.getByText("Pick a password with at least 8 characters."),
    ).toBeInTheDocument();

    // Switching mode clears the error and the pending timer.
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
    await advance(500);
    expect(
      screen.queryByText("Pick a password with at least 8 characters."),
    ).not.toBeInTheDocument();
  });

  it("has no accessibility violations on sign in", async () => {
    vi.useRealTimers();
    const { container } = render(<DashboardTemplate defaultScreen="sign-in" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("DashboardTemplate auth: forgot password", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens from sign in and goes back", async () => {
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="sign-in"
        onScreenChange={onScreenChange}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Forgot your password?" }),
    );
    expect(onScreenChange).toHaveBeenLastCalledWith("forgot-password");
    await advance(500);
    expect(
      screen.getByRole("heading", { name: "Reset your password" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
  });

  it("walks email, code (rejecting 000000), password (rejecting a mismatch) and done", async () => {
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="forgot-password"
        onScreenChange={onScreenChange}
      />,
    );

    const progress = screen.getByRole("list", { name: "Progress" });
    expect(within(progress).getAllByRole("listitem")[0]).toHaveAttribute(
      "aria-current",
      "step",
    );

    // Step 1: email.
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    submitForm("Email");
    expect(screen.getByLabelText("Email")).toBeDisabled();
    await advance(1100);
    await advance(500);

    // Step 2: code.
    const codeHeading = screen.getByRole("heading", {
      name: "Check your email",
    });
    expect(codeHeading).toHaveFocus();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(within(progress).getByText("Step 1 of 3, done")).toBeInTheDocument();

    // Too few digits is caught before any request.
    submitForm("Six-digit code");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter all 6 digits from the email.",
    );

    const codeInput = screen.getByLabelText("Six-digit code");
    fireEvent.change(codeInput, { target: { value: "000000" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    submitForm("Six-digit code");
    await advance(1100);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That code is not right. Check the latest email we sent.",
    );
    expect(screen.getByLabelText("Six-digit code")).toHaveValue("");

    // Resending a code clears the field again.
    fireEvent.click(screen.getByRole("button", { name: "Send a new code" }));
    await advance(1100);

    fireEvent.change(screen.getByLabelText("Six-digit code"), {
      target: { value: "123456" },
    });
    submitForm("Six-digit code");
    await advance(1100);
    await advance(500);

    // Step 3: new password.
    expect(
      screen.getByRole("heading", { name: "Choose a new password" }),
    ).toHaveFocus();
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-password-1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "new-password-2" },
    });
    submitForm("New password");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The two passwords don't match.",
    );

    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "new-password-1" },
    });
    submitForm("New password");
    await advance(1100);
    await advance(500);

    // Done.
    expect(screen.getByRole("heading", { name: "All set" })).toHaveFocus();
    expect(within(progress).getByText("Step 3 of 3, done")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
  });

  it("has no accessibility violations on the reset form", async () => {
    vi.useRealTimers();
    const { container } = render(
      <DashboardTemplate defaultScreen="forgot-password" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
