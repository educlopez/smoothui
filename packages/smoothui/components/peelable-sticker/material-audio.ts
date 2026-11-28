"use client";

import { useCallback, useEffect, useRef } from "react";

interface Output {
  context: AudioContext;
  master: GainNode;
}
export type MaterialOutput = () => Output | null;

export function useMaterialAudio(enabled: boolean): MaterialOutput {
  const live = useRef<Output | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (live.current) {
      live.current.master.gain.value = enabled ? 0.28 : 0;
    }
  }, [enabled]);
  useEffect(
    () => () => {
      const output = live.current;
      live.current = null;
      if (output && output.context.state !== "closed") {
        output.context.close().catch(() => undefined);
      }
    },
    []
  );

  return useCallback(() => {
    if (!enabledRef.current || typeof AudioContext === "undefined") {
      return null;
    }
    try {
      if (!live.current) {
        const context = new AudioContext();
        const master = context.createGain();
        master.gain.value = 0.28;
        master.connect(context.destination);
        live.current = { context, master };
      }
      if (live.current.context.state === "suspended") {
        live.current.context.resume().catch(() => undefined);
      }
      return live.current;
    } catch {
      return null;
    }
  }, []);
}
