"use client";
import CertificateStack from "@repo/smoothui/components/certificate-stack";
import { RotateCcw } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export default function CertificateStackDemo() {
  const [replay, setReplay] = useState(0);
  return (
    <div className="relative grid min-h-[min(24rem,100dvh)] w-full place-items-center px-4 py-6">
      <CertificateStack
        date="14 December 2026"
        issuer="Fieldwork Press"
        name="Edu Calvo"
        portrait={
          <Image
            alt=""
            height={112}
            width={112}
            src="/examples/portraits/edu-calvo.webp"
            unoptimized
          />
        }
        replayKey={replay}
      />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setReplay((n) => n + 1)}>
          <RotateCcw aria-hidden="true" className="size-4" /> Replay
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
