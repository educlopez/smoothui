"use client";

import OtpSlots from "@repo/smoothui/components/otp-slots";
import { Check } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export function OtpSlotsDemo() {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const field = useId();
  const complete = value.length === 6;

  return (
    <div className="relative grid w-full justify-items-center gap-5">
      <div className="grid justify-items-center gap-3">
        <label className="font-medium text-sm" htmlFor={field}>
          Confirmation code
        </label>
        <OtpSlots
          aria-label="Confirmation code"
          id={field}
          name="confirmation-code"
          onChange={setValue}
          ref={ref}
          value={value}
        />
        <p
          className="flex h-6 items-center gap-1.5 text-muted-foreground text-xs"
          role="status"
        >
          {complete ? (
            <>
              <Check aria-hidden="true" className="size-3.5 text-success" />{" "}
              Code entered
            </>
          ) : null}
        </p>
      </div>
      <DemoOptionsPanel>
        <DemoOptionButton
          onClick={() => {
            setValue("");
            ref.current?.focus();
          }}
        >
          Clear code
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
export default OtpSlotsDemo;
