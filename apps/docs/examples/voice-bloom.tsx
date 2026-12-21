"use client";

import VoiceBloom, {
  type VoiceBloomState,
} from "@repo/smoothui/components/voice-bloom";
import { useEffect, useRef, useState } from "react";
import { peaks } from "./shared/pronunciation";

export const fullCanvas = true;

export default function VoiceBloomDemo() {
  const [state, setState] = useState<VoiceBloomState>("idle");
  const [level, setLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [message, setMessage] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state !== "listening") {
      return;
    }
    let frame = 0;
    const update = () => {
      const { current } = audio;
      if (current?.duration) {
        const bin = Math.floor(
          (current.currentTime / current.duration) * peaks.length,
        );
        setLevel(peaks[bin] ?? 0);
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [state]);

  useEffect(() => {
    if (state !== "processing") {
      return;
    }
    const finish = window.setTimeout(() => {
      setState("idle");
      setTranscript("");
    }, 1550);
    return () => window.clearTimeout(finish);
  }, [state]);

  function process(text: string) {
    audio.current?.pause();
    setLevel(0);
    setTranscript(text);
    setState("processing");
  }

  async function play() {
    const { current } = audio;
    if (!current?.paused) {
      return;
    }
    setMessage("");
    current.currentTime = 0;
    try {
      await current.play();
    } catch {
      setMessage("The voice sample could not play.");
      setState("idle");
    }
  }

  return (
    <div className="in-[#poster-root:not([data-gallery-capture])]:mx-auto grid h-dvh in-[#poster-root:not([data-gallery-capture])]:h-64 w-full in-[#poster-root:not([data-gallery-capture])]:max-w-3xl place-items-center px-4">
      <VoiceBloom
        className="max-w-[35rem]"
        level={level}
        onAttach={() => file.current?.click()}
        onCancel={() => {
          audio.current?.pause();
          setLevel(0);
          setState("idle");
          setTranscript("");
        }}
        onStart={play}
        onStop={() => process("")}
        onSubmit={process}
        startLabel="Play voice sample"
        state={state}
        transcript={transcript}
      />
      <audio
        aria-label="SmoothUI pronunciation sample"
        onEnded={() => process("SmoothUI")}
        onPlaying={() => setState("listening")}
        preload="none"
        ref={audio}
        src="/smoothui-pronunciation.mp3"
      >
        <track
          kind="captions"
          label="English"
          src="data:text/vtt,WEBVTT%0A%0A00:00:00.000%20--%3E%2000:00:01.489%0ASmoothUI"
          srcLang="en"
        />
      </audio>
      <input
        aria-label="Attach a local file"
        hidden
        onChange={(event) => {
          const attachment = event.currentTarget.files?.[0];
          if (attachment) {
            setMessage(`${attachment.name} selected. No file was uploaded.`);
            event.currentTarget.value = "";
          }
        }}
        ref={file}
        type="file"
      />
      <p className="sr-only" role="status">
        {message}
      </p>
    </div>
  );
}
