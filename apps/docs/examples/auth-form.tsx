"use client";

import type {
  AuthFormMode,
  AuthFormStatus,
  AuthFormValues,
} from "@repo/smoothui/components/auth-form";
import AuthForm from "@repo/smoothui/components/auth-form";
import { useEffect, useRef, useState } from "react";

const SUBMIT_DELAY_MS = 1200;

export default function AuthFormDemo() {
  const [mode, setMode] = useState<AuthFormMode>("sign-in");
  const [status, setStatus] = useState<AuthFormStatus>("idle");
  const [error, setError] = useState<string | undefined>(undefined);
  const pendingRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(pendingRef.current), []);

  const handleModeChange = (nextMode: AuthFormMode) => {
    clearTimeout(pendingRef.current);
    setMode(nextMode);
    setStatus("idle");
    setError(undefined);
  };

  const handleSubmit = (values: AuthFormValues) => {
    setStatus("submitting");
    setError(undefined);

    clearTimeout(pendingRef.current);
    pendingRef.current = setTimeout(() => {
      if (values.password.length > 0 && values.password.length < 8) {
        setStatus("error");
        setError("That password looks too short. Try again.");
        return;
      }
      setStatus("success");
    }, SUBMIT_DELAY_MS);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm justify-center px-4 py-8">
      <AuthForm
        error={error}
        mode={mode}
        onModeChange={handleModeChange}
        onSubmit={handleSubmit}
        status={status}
      />
    </div>
  );
}
