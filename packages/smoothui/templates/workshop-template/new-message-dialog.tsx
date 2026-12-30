"use client";

import Combobox from "@repo/smoothui/components/combobox";
import Dialog from "@repo/smoothui/components/dialog";
import Select from "@repo/smoothui/components/select";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import Textarea from "@repo/smoothui/components/textarea";
import { type FormEvent, useId, useState } from "react";
import { type Job, type JobStage, STAGES } from "./workshop-data";

export interface NewMessage {
  jobId: string;
  stage: JobStage;
  text: string;
}

/** Writes first to a rider. The message joins their job, and can move it on. */
export const NewMessageDialog = ({
  onOpenChange,
  onSend,
  open,
  threads,
}: {
  onOpenChange: (open: boolean) => void;
  onSend: (message: NewMessage) => void;
  open: boolean;
  threads: Job[];
}) => {
  const id = useId();
  const [jobId, setJobId] = useState("");
  // Null until it is changed: the job keeps the stage it has.
  const [picked, setStage] = useState<JobStage | null>(null);
  const [text, setText] = useState("");
  const stage =
    picked ?? threads.find((thread) => thread.id === jobId)?.stage ?? STAGES[0];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSend({ jobId, stage, text: text.trim() });
    setJobId("");
    setStage(null);
    setText("");
  };

  return (
    <Dialog
      footer={
        <>
          <SmoothButton
            onClick={() => onOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancel
          </SmoothButton>
          <SmoothButton
            disabled={!(jobId && text.trim())}
            form={id}
            type="submit"
            variant="candy"
          >
            Send
          </SmoothButton>
        </>
      }
      onOpenChange={onOpenChange}
      open={open}
      title="New message"
    >
      <form className="grid gap-4" id={id} onSubmit={submit}>
        <div className="grid gap-1.5">
          <span className="font-medium text-sm" id={`${id}-job`}>
            Job
          </span>
          <Combobox
            aria-labelledby={`${id}-job`}
            className="w-full"
            emptyText="No job found"
            onValueChange={setJobId}
            options={threads.map((thread) => ({
              label: `${thread.name}, ${thread.bike}`,
              value: thread.id,
            }))}
            placeholder="Choose a job"
            value={jobId}
          />
        </div>
        <div className="grid gap-1.5">
          <span className="font-medium text-sm" id={`${id}-stage`}>
            Stage
          </span>
          <Select
            aria-labelledby={`${id}-stage`}
            onValueChange={(value) => setStage(value as JobStage)}
            options={STAGES.map((item) => ({ label: item, value: item }))}
            value={stage}
          />
        </div>
        <div className="grid gap-1.5">
          <label className="font-medium text-sm" htmlFor={`${id}-text`}>
            Message
          </label>
          <Textarea
            id={`${id}-text`}
            onChange={(event) => setText(event.target.value)}
            required
            rows={5}
            value={text}
          />
        </div>
      </form>
    </Dialog>
  );
};

export default NewMessageDialog;
