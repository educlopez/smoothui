"use client";
import HalftoneUpload from "@repo/smoothui/components/halftone-upload";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

export const fullCanvas = true;

const PREVIEW_UPLOAD_MS = 5000;
const PREVIEW_REMOVE_MS = 380;

export default function HalftoneUploadDemo() {
  const [preview, setPreview] = useState<{ name: string; src: string }>();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const reduced = useReducedMotion();
  const objectUrl = useRef<string>(null);
  const clearUrl = useCallback(() => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
  }, []);
  useEffect(() => clearUrl, [clearUrl]);
  useEffect(() => {
    if (!preview) {
      return;
    }
    let frame = 0;
    const start = performance.now();
    const update = (now: number) => {
      const elapsed = Math.max(0, now - start);
      if (removing) {
        const remaining = reduced
          ? 0
          : Math.max(0, 1 - elapsed / PREVIEW_REMOVE_MS);
        if (remaining === 0) {
          clearUrl();
          setPreview(undefined);
          setProgress(0);
          setRemoving(false);
          return;
        }
        setProgress(remaining);
        frame = requestAnimationFrame(update);
        return;
      }
      const next = Math.min(1, elapsed / PREVIEW_UPLOAD_MS);
      setProgress(next);
      if (next < 1) {
        frame = requestAnimationFrame(update);
      }
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [clearUrl, preview, reduced, removing]);

  return (
    <div className="grid min-h-[var(--demo-stage-height,20rem)] w-full place-items-center px-5 py-5">
      <div className="w-full max-w-[22rem]">
        <HalftoneUpload
          error={error}
          onClear={() => {
            setRemoving(true);
            setError("");
          }}
          onFile={(file) => {
            if (
              !(file.type.startsWith("image/") && file.size <= 12 * 1024 * 1024)
            ) {
              setError("Choose an image up to 12 MB.");
              return;
            }
            clearUrl();
            const src = URL.createObjectURL(file);
            objectUrl.current = src;
            setProgress(0);
            setRemoving(false);
            setError("");
            setPreview({ name: file.name, src });
          }}
          preview={preview}
          progress={progress}
        />
      </div>
    </div>
  );
}
