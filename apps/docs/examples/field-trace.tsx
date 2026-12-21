"use client";
import Checkbox from "@repo/smoothui/components/checkbox";
import FieldTrace from "@repo/smoothui/components/field-trace";
import Input from "@repo/smoothui/components/input";
import { cn } from "@repo/smoothui-utils";
import { useId, useMemo, useState } from "react";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MODES = ["Silent", "Explains"] as const;

export const fullCanvas = true;

export default function FieldTraceDemo() {
  const identity = useId();
  const [project, setProject] = useState("Edition 01");
  const [email, setEmail] = useState("");
  const [terms, setTerms] = useState(false);
  const [mode, setMode] = useState<(typeof MODES)[number]>("Silent");
  const [created, setCreated] = useState(false);
  const badName = !project.trim();
  const badEmail = !EMAIL.test(email);
  const blocked = badName || badEmail || !terms;
  const explains = mode === "Explains";
  const targets = useMemo(
    () =>
      explains
        ? [
            ...(badName ? ["project"] : []),
            ...(badEmail ? ["email"] : []),
            ...(terms ? [] : ["terms"]),
          ]
        : [],
    [explains, badEmail, badName, terms],
  );

  return (
    <div className="grid min-h-[var(--demo-stage-height,22rem)] w-full content-center justify-items-center gap-5 px-3 py-5">
      <FieldTrace className="w-full max-w-[19rem]" targets={targets}>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!blocked) {
              setCreated(true);
            }
          }}
        >
          <div className="grid gap-1">
            <label
              className="text-muted-foreground text-xs"
              htmlFor={`${identity}-project`}
            >
              Project name
            </label>
            <Input
              aria-describedby={
                explains && badName ? `${identity}-project-error` : undefined
              }
              aria-invalid={explains && badName}
              className={cn(
                "rounded-lg border-transparent bg-muted shadow-none",
                explains &&
                  badName &&
                  "bg-destructive/8 aria-invalid:border-transparent",
              )}
              data-trace-target="project"
              id={`${identity}-project`}
              name="project"
              onChange={(event) => setProject(event.currentTarget.value)}
              required
              value={project}
            />
            <span className="sr-only" id={`${identity}-project-error`}>
              Enter a project name.
            </span>
          </div>
          <div className="grid gap-1">
            <label
              className="text-muted-foreground text-xs"
              htmlFor={`${identity}-email`}
            >
              Email
            </label>
            <Input
              aria-describedby={
                explains && badEmail ? `${identity}-email-error` : undefined
              }
              aria-invalid={explains && badEmail}
              autoComplete="email"
              className={cn(
                "rounded-lg border-transparent bg-muted shadow-none",
                explains &&
                  badEmail &&
                  "bg-destructive/8 aria-invalid:border-transparent",
              )}
              data-trace-target="email"
              id={`${identity}-email`}
              name="email"
              onChange={(event) => setEmail(event.currentTarget.value)}
              placeholder="you@studio.com"
              required
              type="email"
              value={email}
            />
            <span className="sr-only" id={`${identity}-email-error`}>
              Enter a valid email address.
            </span>
          </div>
          <label
            className="flex min-h-10 items-center gap-2 text-foreground text-xs"
            htmlFor={`${identity}-terms`}
          >
            <Checkbox
              aria-describedby={
                explains && !terms ? `${identity}-terms-error` : undefined
              }
              aria-invalid={explains && !terms}
              checked={terms}
              data-trace-target="terms"
              id={`${identity}-terms`}
              name="terms"
              onCheckedChange={setTerms}
              required
            />
            I agree to the terms
          </label>
          <span className="sr-only" id={`${identity}-terms-error`}>
            Accept the terms to continue.
          </span>
          <div
            className={cn(blocked && "cursor-not-allowed")}
            data-trace-attempt=""
            data-trace-origin=""
          >
            <button
              className="focus-ring state-transition min-h-10 w-full rounded-xl bg-primary px-4 font-medium text-primary-foreground text-sm outline-none hover:bg-muted disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground/65"
              disabled={blocked || created}
              type="submit"
            >
              {created ? "Project created" : "Create project"}
            </button>
          </div>
        </form>
      </FieldTrace>
      <fieldset
        aria-label="Validation feedback"
        className="flex w-fit gap-1 rounded-full bg-muted p-1"
      >
        {MODES.map((option) => (
          <button
            aria-pressed={option === mode}
            className={cn(
              "focus-ring state-transition min-h-9 rounded-full px-3 text-xs outline-none",
              option === mode
                ? "bg-card font-medium text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
            key={option}
            onClick={() => setMode(option)}
            type="button"
          >
            {option}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
