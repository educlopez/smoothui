"use client";

import RichPopover from "@repo/smoothui/components/rich-popover";
import Image from "next/image";

export default function RichPopoverDemo() {
  return (
    <div className="grid min-h-48 place-items-center">
      <RichPopover
        href="https://smoothui.dev"
        preview={
          <Image
            alt="SmoothUI homepage preview"
            height={180}
            src="/examples/rich-popover/smoothui.webp"
            width={288}
          />
        }
        title="SmoothUI"
        trigger={
          <button
            className="focus-ring state-transition cursor-pointer rounded-lg border border-border px-3 py-2 text-sm outline-none hover:bg-muted"
            type="button"
          >
            smoothui.dev
          </button>
        }
      />
    </div>
  );
}
