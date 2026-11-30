"use client";

import AsciiRender from "@repo/smoothui/components/ascii-render";
import Image from "next/image";
import { useState } from "react";

const IMAGE = "/examples/dynamic-island/aren.webp";

export default function AsciiRenderDemo() {
  const [ascii, setAscii] = useState(false);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid size-52 place-items-center overflow-hidden">
        {ascii ? (
          <AsciiRender
            alt="Portrait converted to ASCII"
            className="max-h-full max-w-full"
            color="mono"
            columns={46}
            fontSize={5}
            source={{ src: IMAGE, type: "image" }}
          />
        ) : (
          <Image
            alt="Original portrait"
            className="size-full rounded-lg object-cover"
            height={208}
            src={IMAGE}
            width={208}
          />
        )}
      </div>
      <button
        aria-pressed={ascii}
        className="focus-ring rounded-full bg-card px-3 py-2 text-sm outline-none hover:bg-secondary"
        onClick={() => setAscii((value) => !value)}
        type="button"
      >
        ASCII
      </button>
    </div>
  );
}
