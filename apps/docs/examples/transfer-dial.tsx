"use client";

import TransferDial from "@repo/smoothui/components/transfer-dial";
import { useEffect, useRef, useState } from "react";

const duration = 4000;

export default function TransferDialDemo() {
  const started = useRef(0);
  const raf = useRef(0);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const start = () => {
    cancelAnimationFrame(raf.current);
    started.current = performance.now();
    setProgress(0);
    setRunning(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - started.current) / duration);
      setProgress(t === 1 ? 100 : 100 * (t + Math.sin(t * Math.PI) * 0.08));
      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        setRunning(false);
      }
    };
    raf.current = requestAnimationFrame(tick);
  };
  return (
    <div className="relative isolate grid min-h-[min(22rem,100dvh)] w-full place-items-center overflow-hidden p-3">
      {/* biome-ignore lint/performance/noImgElement: This decorative local photo stays behind the live glass. */}
      <img
        alt=""
        className="pointer-events-none absolute inset-0 -z-10 size-full object-cover"
        height={720}
        src="/examples/gallery-art/terracotta-dunes.webp"
        width={1080}
      />
      <TransferDial
        label="Field archive"
        onStart={start}
        onCancel={() => {
          cancelAnimationFrame(raf.current);
          setRunning(false);
          setProgress(0);
        }}
        progress={progress}
        remaining={
          running ? `0:0${Math.ceil((100 - progress) / 25)}` : undefined
        }
        running={running}
        speed={running ? "48 MB/s" : undefined}
        transferred={`${(progress * 0.002).toFixed(2)} GB`}
      />
    </div>
  );
}
