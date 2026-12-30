"use client";

import type {
  AuthFormMode,
  AuthFormStatus,
  AuthFormValues,
} from "@repo/smoothui/components/auth-form";
import AuthForm from "@repo/smoothui/components/auth-form";
import Field, { FieldLabel } from "@repo/smoothui/components/field";
import Input from "@repo/smoothui/components/input";
import LiquidMetal from "@repo/smoothui/components/liquid-metal";
import OtpSlots from "@repo/smoothui/components/otp-slots";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { ArrowLeft, CircleCheck, MailCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
import {
  ACTIVITY,
  type AuthScreen,
  formatCurrency,
  KPIS,
  WORKSPACE,
} from "./dashboard-data";
import { SmoothUILogo } from "./smoothui-logo";

const SUBMIT_DELAY_MS = 1100;
const SUCCESS_HOLD_MS = 700;
const CODE_LENGTH = 6;

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

const [MRR] = KPIS;

/**
 * Form on one side, a live material on the other. The liquid metal panel is
 * there for atmosphere, with a card of real numbers from the dashboard behind
 * the door floating on it. It drops out below `lg`, so a phone gets the form
 * and nothing else.
 */
export const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="grid h-full min-h-0 w-full overflow-y-auto bg-background text-foreground lg:grid-cols-2">
    <div className="flex min-h-full flex-col px-6 py-8 sm:px-10">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <span className="mb-8 block text-foreground">
          <SmoothUILogo className="h-7 w-auto" />
          <span className="sr-only">{WORKSPACE.name}</span>
        </span>
        {children}
      </div>
      <p className="text-muted-foreground text-sm">
        © 2026 {WORKSPACE.name}. Demo data.
      </p>
    </div>

    <aside
      aria-label={`${WORKSPACE.name} at a glance`}
      className="relative hidden min-h-0 lg:block"
    >
      <LiquidMetal
        className="absolute inset-0 h-full w-full rounded-none"
        distortion={0.9}
        speed={0.5}
        variant="chrome"
      />
      <div className="absolute inset-x-10 bottom-10 rounded-2xl border border-background/40 bg-background/70 p-6 text-foreground shadow-black/10 shadow-xl backdrop-blur-xl">
        <p className="text-balance font-semibold text-2xl tracking-tight">
          Every subscription, one calm screen.
        </p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-muted-foreground text-sm">{MRR.label}</p>
            <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
              {formatCurrency(MRR.value)}
            </p>
          </div>
          <ul className="flex -space-x-2">
            {ACTIVITY.slice(0, 4).map((item) => (
              <li key={item.id}>
                <img
                  alt=""
                  className="size-9 rounded-full object-cover ring-2 ring-background"
                  height={36}
                  src={item.avatar}
                  width={36}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  </div>
);

/* -------------------------------------------------------------------------- */
/*                              Sign in / Sign up                             */
/* -------------------------------------------------------------------------- */

export interface AuthScreenProps {
  /** Called once a sign-in or sign-up has succeeded. */
  onAuthenticated: () => void;
  onNavigate: (screen: AuthScreen) => void;
}

/**
 * Sign in and sign up share one `AuthForm`, so switching between them animates
 * the header in place instead of swapping the whole screen.
 *
 * The only rule the fake backend enforces: a password shorter than 8 characters
 * is rejected, so the error state is one keystroke away.
 */
export const CredentialsScreen = ({
  mode,
  onAuthenticated,
  onNavigate,
}: AuthScreenProps & { mode: AuthFormMode }) => {
  const [status, setStatus] = useState<AuthFormStatus>("idle");
  const [error, setError] = useState<string>();
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const changeMode = (next: AuthFormMode) => {
    clearTimeout(timerRef.current);
    setStatus("idle");
    setError(undefined);
    onNavigate(next);
  };

  const submit = (values: AuthFormValues) => {
    setStatus("submitting");
    setError(undefined);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (values.password.length > 0 && values.password.length < 8) {
        setStatus("error");
        setError(
          mode === "sign-in"
            ? "That email and password don't match. Try again or reset your password."
            : "Pick a password with at least 8 characters.",
        );
        return;
      }
      setStatus("success");
      // Let the success state read before the dashboard replaces it.
      timerRef.current = setTimeout(onAuthenticated, SUCCESS_HOLD_MS);
    }, SUBMIT_DELAY_MS);
  };

  return (
    <AuthLayout>
      <AuthForm
        error={error}
        footer={
          mode === "sign-in" ? (
            <p className="mt-2 text-center">
              <SmoothButton
                className="h-auto p-0 text-muted-foreground text-sm hover:text-foreground"
                onClick={() => onNavigate("forgot-password")}
                type="button"
                variant="link"
              >
                Forgot your password?
              </SmoothButton>
            </p>
          ) : (
            <p className="mt-6 text-pretty text-center text-muted-foreground text-xs">
              By creating an account you agree to the Terms of Service and
              Privacy Policy.
            </p>
          )
        }
        mode={mode}
        onModeChange={changeMode}
        onSubmit={submit}
        showMagicLink={mode === "sign-in"}
        status={status}
      />
    </AuthLayout>
  );
};

/* -------------------------------------------------------------------------- */
/*                               Forgot password                              */
/* -------------------------------------------------------------------------- */

type ResetStep = "email" | "code" | "password" | "done";

const STEP_INDEX: Record<ResetStep, number> = {
  code: 1,
  done: 3,
  email: 0,
  password: 2,
};

/**
 * Three steps: send a code, enter it, choose a new password. Every step is a
 * real form with its own submit, so Enter always moves forward.
 *
 * The fake backend accepts any six digits except 000000, which is how the
 * wrong-code state can be seen.
 */
export const ForgotPasswordScreen = ({
  onNavigate,
}: Pick<AuthScreenProps, "onNavigate">) => {
  const shouldReduceMotion = useReducedMotion();
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string>();
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Each step is a new screen for a screen reader: move focus to its heading.
  // biome-ignore lint/correctness/useExhaustiveDependencies: focus follows the step change only
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const pretend = (next: () => void) => {
    setIsPending(true);
    setError(undefined);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsPending(false);
      next();
    }, SUBMIT_DELAY_MS);
  };

  const sendCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    pretend(() => setStep("code"));
  };

  const checkCode = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (code.length < CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits from the email.`);
      return;
    }
    pretend(() => {
      if (code === "000000") {
        setError("That code is not right. Check the latest email we sent.");
        setCode("");
        return;
      }
      setStep("password");
    });
  };

  const savePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("password") !== data.get("confirm")) {
      setError("The two passwords don't match.");
      return;
    }
    pretend(() => setStep("done"));
  };

  const content: Record<
    ResetStep,
    { body: ReactNode; description: ReactNode; title: string }
  > = {
    code: {
      body: (
        <form className="grid gap-4" onSubmit={checkCode}>
          <OtpSlots
            aria-label="Six-digit code"
            maxLength={CODE_LENGTH}
            onChange={(value: string) => {
              setCode(value);
              setError(undefined);
            }}
            onComplete={() => undefined}
            value={code}
          />
          <SubmitButton pending={isPending}>Verify code</SubmitButton>
          <SmoothButton
            className="justify-self-center text-muted-foreground"
            disabled={isPending}
            onClick={() => pretend(() => setCode(""))}
            size="sm"
            type="button"
            variant="ghost"
          >
            Send a new code
          </SmoothButton>
        </form>
      ),
      description: (
        <>
          We sent a {CODE_LENGTH}-digit code to{" "}
          <span className="font-medium text-foreground">{email}</span>. It
          expires in 10 minutes.
        </>
      ),
      title: "Check your email",
    },
    done: {
      body: (
        <SmoothButton
          className="w-full"
          onClick={() => onNavigate("sign-in")}
          size="lg"
          type="button"
          variant="candy"
        >
          Back to sign in
        </SmoothButton>
      ),
      description: "Your password has been changed. Sign in with the new one.",
      title: "All set",
    },
    email: {
      body: (
        <form className="grid gap-4" onSubmit={sendCode}>
          <Field name="email">
            <FieldLabel>Email</FieldLabel>
            <Input
              autoComplete="email"
              className="min-h-11"
              disabled={isPending}
              inputMode="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </Field>
          <SubmitButton pending={isPending}>Send reset code</SubmitButton>
        </form>
      ),
      description:
        "Enter the email you sign in with and we'll send you a code to reset your password.",
      title: "Reset your password",
    },
    password: {
      body: (
        <form className="grid gap-4" onSubmit={savePassword}>
          <Field name="password">
            <FieldLabel>New password</FieldLabel>
            <Input
              autoComplete="new-password"
              className="min-h-11"
              disabled={isPending}
              minLength={8}
              name="password"
              required
              type="password"
            />
          </Field>
          <Field name="confirm">
            <FieldLabel>Confirm new password</FieldLabel>
            <Input
              autoComplete="new-password"
              className="min-h-11"
              disabled={isPending}
              minLength={8}
              name="confirm"
              required
              type="password"
            />
          </Field>
          <SubmitButton pending={isPending}>Update password</SubmitButton>
        </form>
      ),
      description: "At least 8 characters. You'll use it on every device.",
      title: "Choose a new password",
    },
  };

  const current = content[step];
  const Icon = step === "done" ? CircleCheck : MailCheck;

  return (
    <AuthLayout>
      <div className="w-full max-w-sm">
        {step === "done" ? null : (
          <SmoothButton
            className="mb-6 -ml-3 text-muted-foreground"
            onClick={() => onNavigate("sign-in")}
            size="sm"
            type="button"
            variant="ghost"
          >
            <ArrowLeft aria-hidden="true" size={14} />
            Back to sign in
          </SmoothButton>
        )}

        <ol aria-label="Progress" className="mb-6 flex gap-1.5">
          {(["email", "code", "password"] as const).map((item, index) => (
            <li
              aria-current={item === step ? "step" : undefined}
              className={cn(
                "state-transition h-1 flex-1 rounded-full",
                index <= STEP_INDEX[step] ? "bg-brand" : "bg-foreground/10",
              )}
              key={item}
            >
              <span className="sr-only">
                Step {index + 1} of 3{index < STEP_INDEX[step] ? ", done" : ""}
              </span>
            </li>
          ))}
        </ol>

        <AnimatePresence initial={false} mode="wait">
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -8 }}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
            key={step}
            transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_SNAPPY}
          >
            {step === "code" || step === "done" ? (
              <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Icon aria-hidden="true" size={18} />
              </span>
            ) : null}
            <h2
              className="font-semibold text-xl"
              ref={headingRef}
              tabIndex={-1}
            >
              {current.title}
            </h2>
            <p className="mt-1 mb-6 text-pretty text-muted-foreground text-sm">
              {current.description}
            </p>

            {error ? (
              <p
                className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive-ink text-sm"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            {current.body}
          </motion.div>
        </AnimatePresence>
      </div>
    </AuthLayout>
  );
};

const SubmitButton = ({
  children,
  pending,
}: {
  children: ReactNode;
  pending: boolean;
}) => (
  <SmoothButton
    className="w-full"
    disabled={pending}
    loading={pending}
    size="lg"
    type="submit"
    variant="candy"
  >
    {children}
  </SmoothButton>
);
