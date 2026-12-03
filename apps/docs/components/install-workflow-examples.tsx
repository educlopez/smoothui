"use client";

import { OtpSlots } from "@repo/smoothui/components/otp-slots";
import Progress from "@repo/smoothui/components/progress";
import { useEffect, useId, useRef, useState } from "react";

const buttonClass =
  "focus-ring state-transition inline-flex min-h-10 items-center justify-center rounded-md border border-border px-3 text-sm outline-none hover:bg-muted disabled:opacity-50 aria-disabled:opacity-50";

type Upload =
  | { kind: "ready" | "processing" | "done" }
  | { kind: "uploading"; percent: number };

export function UploadProgressExample() {
  const [upload, setUpload] = useState<Upload>({ kind: "ready" });
  useEffect(() => {
    if (upload.kind === "uploading") {
      const id = setTimeout(() => {
        const percent = upload.percent + 20;
        setUpload(
          percent > 100
            ? { kind: "processing" }
            : { kind: "uploading", percent }
        );
      }, 240);
      return () => clearTimeout(id);
    }
    if (upload.kind === "processing") {
      const id = setTimeout(() => setUpload({ kind: "done" }), 1200);
      return () => clearTimeout(id);
    }
  }, [upload]);

  const busy = upload.kind === "uploading" || upload.kind === "processing";
  const label =
    upload.kind === "processing" ? "Processing file" : "Upload progress";
  const status = {
    done: "Upload complete.",
    processing: "Processing the file.",
    ready: "Ready to upload.",
    uploading: "Uploading the file.",
  }[upload.kind];
  const value =
    upload.kind === "uploading"
      ? upload.percent
      : { done: 100, processing: null, ready: 0 }[upload.kind];

  return (
    <div className="not-prose grid gap-3 rounded-xl border border-border bg-card p-4">
      <Progress label={label} showValue={value !== null} value={value} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm" role="status">
          {status}
        </p>
        <button
          aria-disabled={busy}
          className={buttonClass}
          onClick={() => {
            if (!busy) {
              setUpload({ kind: "uploading", percent: 0 });
            }
          }}
          type="button"
        >
          {upload.kind === "done" ? "Run again" : "Simulate upload"}
        </button>
      </div>
    </div>
  );
}

const DEMO_CODE = "123456";
type Verification = "idle" | "invalid" | "verified" | "resent";

export function OtpVerificationExample() {
  const inputRef = useRef<HTMLDivElement>(null);
  const resultId = useId();
  const [code, setCode] = useState("");
  const [state, setState] = useState<Verification>("idle");
  return (
    <form
      className="not-prose flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === DEMO_CODE.length) {
          setState(code === DEMO_CODE ? "verified" : "invalid");
        }
      }}
    >
      <div ref={inputRef}>
        <OtpSlots
          aria-describedby={resultId}
          aria-label="Verification code"
          onChange={(value) => {
            setCode(value);
            setState("idle");
          }}
          value={code}
        />
      </div>
      <p
        className={
          state === "invalid"
            ? "text-destructive text-sm"
            : "text-muted-foreground text-sm"
        }
        id={resultId}
        role="status"
      >
        {
          {
            idle: "Waiting for a code.",
            invalid: "That code is incorrect. Try again or resend it.",
            resent: "Demo code reset. Enter 123456.",
            verified: "Code verified.",
          }[state]
        }
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className={buttonClass}
          disabled={code.length !== DEMO_CODE.length || state === "verified"}
          type="submit"
        >
          Verify code
        </button>
        <button
          className={buttonClass}
          onClick={() => {
            setCode("");
            setState("resent");
            inputRef.current?.querySelector("input")?.focus();
          }}
          type="button"
        >
          Resend code
        </button>
      </div>
    </form>
  );
}
