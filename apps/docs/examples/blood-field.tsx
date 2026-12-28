"use client";
import BloodField from "@repo/smoothui/components/blood-field";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { type FormEvent, useState } from "react";

export const fullCanvas = true;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BloodFieldDemo() {
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    const valid = EMAIL.test(email);
    setSent(valid);
    setError(valid ? undefined : "Enter a full email address");
  };
  return (
    <div className="grid h-dvh in-[#poster-root]:h-[26rem] w-full place-items-center overflow-hidden px-6">
      <form
        className="flex w-full max-w-sm flex-col gap-4"
        noValidate
        onSubmit={submit}
      >
        <BloodField
          autoComplete="email"
          defaultValue="ada@"
          error={error}
          label="Email"
          name="email"
          onChange={() => {
            setError(undefined);
            setSent(false);
          }}
          required
          type="email"
        />
        <SmoothButton type="submit">Subscribe</SmoothButton>
        <p className="sr-only" role="status">
          {sent ? "Subscribed" : ""}
        </p>
      </form>
    </div>
  );
}
