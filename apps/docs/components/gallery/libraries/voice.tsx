"use client";
import VoiceTide from "@repo/smoothui/components/voice-tide";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function Pronunciation({
  src,
  word,
  peaks,
}: {
  src: string;
  word: string;
  peaks: readonly number[];
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    const node = audio.current;
    if (!(node && playing)) {
      return;
    }
    let frame = 0;
    function update() {
      if (node?.duration) {
        setProgress(node.currentTime / node.duration);
      }
      frame = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <div className="w-[86%] max-w-80 rounded-3xl bg-card p-5 shadow-lg ring-1 ring-border">
      {/* biome-ignore lint/a11y/useMediaCaption: The displayed word is the entire transcript. */}
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setProgress(0)}
        aria-label={word}
      />
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <strong className="text-xl tracking-tight">{word}</strong>
        <span className="text-muted-foreground text-xs" role="status">
          {error ? "Unavailable" : "Pronunciation"}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          className="focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background outline-none"
          aria-label={(playing ? "Pause " : "Play ") + word}
          onClick={async () => {
            const node = audio.current;
            if (!node) {
              return;
            }
            if (!node.paused) {
              node.pause();
              return;
            }
            setError(false);
            try {
              await node.play();
            } catch {
              setError(true);
            }
          }}
        >
          {playing ? (
            <Pause size={17} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={17} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <VoiceTide
          peaks={peaks}
          progress={progress}
          className="h-12 min-w-0 flex-1 gap-0.5"
        />
      </div>
    </div>
  );
}
