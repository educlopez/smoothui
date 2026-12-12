"use client";
import VoiceTide from "@repo/smoothui/components/voice-tide";
import { useEffect, useRef, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { peaks } from "./shared/pronunciation";

const modes = ["listening", "thinking", "idle"] as const;
export const fullCanvas = true;
export default function VoiceTideDemo() {
  const [mode, setMode] = useState<(typeof modes)[number]>("listening");
  const [paused, setPaused] = useState(false);
  const [level, setLevel] = useState(0.89);
  const [sample, setSample] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const clip = useRef<HTMLAudioElement>(null);
  const playing = sample !== null;
  useEffect(() => {
    const audio = clip.current;
    if (!(audio && playing)) {
      return;
    }
    let frame = 0;
    const update = () => {
      if (audio.duration) {
        const index = Math.floor(
          (audio.currentTime / audio.duration) * peaks.length
        );
        setSample(peaks[index] ?? 0);
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const stop = () => {
    clip.current?.pause();
    setSample(null);
  };
  const play = async () => {
    const audio = clip.current;
    if (!audio) {
      return;
    }
    setError(false);
    setPaused(false);
    audio.currentTime = 0;
    try {
      await audio.play();
    } catch {
      setError(true);
    }
  };
  return (
    <div className="relative w-full">
      <div className="in-[#poster-root]:mx-auto grid in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl place-items-center overflow-hidden bg-smooth-1000 dark:bg-smooth-50">
        <VoiceTide
          level={sample ?? level}
          state={mode}
          paused={paused}
          className="aspect-[5/2] h-auto w-[94%] max-w-3xl"
        />
      </div>
      <audio
        src="/smoothui-pronunciation.mp3"
        aria-label="SmoothUI"
        preload="none"
        ref={clip}
        onPlay={() => setSample(peaks[0])}
        onEnded={stop}
        onError={() => {
          stop();
          setError(true);
        }}
      >
        <track
          kind="captions"
          label="English"
          srcLang="en"
          src="data:text/vtt,WEBVTT%0A%0A00:00:00.000%20--%3E%2000:00:03.000%0ASmoothUI"
        />
      </audio>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="State"
          options={modes.map((value) => ({ label: value, value }))}
          value={mode}
          onChange={(event) => {
            stop();
            setMode(
              modes.find((value) => value === event.target.value) ?? "listening"
            );
          }}
        />
        {mode === "listening" && !playing && (
          <DemoOptionRange
            label="Level"
            min={0}
            max={1}
            step={0.01}
            value={level}
            onChange={(event) => setLevel(event.currentTarget.valueAsNumber)}
          />
        )}
        {mode === "listening" && (
          <DemoOptionButton onClick={playing ? stop : play}>
            {playing ? "Stop sample" : "Play voice sample"}
          </DemoOptionButton>
        )}
        {error ? <span role="status">Sample unavailable</span> : null}
        {mode !== "idle" && !playing && (
          <DemoOptionButton onClick={() => setPaused(!paused)}>
            {paused ? "Resume" : "Pause"}
          </DemoOptionButton>
        )}
      </DemoOptionsPanel>
    </div>
  );
}
