/** Samples newly decoded frames, bounded by the requested cadence. */
export function sampleVideoFrames(
  video: HTMLVideoElement,
  framesPerSecond: number,
  sample: () => void,
) {
  const hz = Number.isFinite(framesPerSecond) ? framesPerSecond : 12;
  const interval = 1000 / Math.min(60, Math.max(1, hz));
  let lastSample = Number.NEGATIVE_INFINITY;
  let lastTime = Number.NEGATIVE_INFINITY;
  let frame = 0;
  let stopped = false;

  function tick(now: number, mediaTime: number) {
    if (
      !stopped &&
      now - lastSample >= interval - 1 &&
      mediaTime !== lastTime
    ) {
      // Keep cadence when video callback timing lands a few milliseconds late.
      lastSample = Number.isFinite(lastSample)
        ? Math.max(lastSample + interval, now - interval)
        : now;
      lastTime = mediaTime;
      sample();
    }
  }

  if (
    typeof video.requestVideoFrameCallback === "function" &&
    typeof video.cancelVideoFrameCallback === "function"
  ) {
    const next: VideoFrameRequestCallback = (now, metadata) => {
      tick(now, metadata.mediaTime);
      if (!stopped) {
        frame = video.requestVideoFrameCallback(next);
      }
    };
    frame = video.requestVideoFrameCallback(next);
    return () => {
      stopped = true;
      video.cancelVideoFrameCallback(frame);
    };
  }

  const next = (now: number) => {
    tick(now, video.currentTime);
    if (!stopped) {
      frame = requestAnimationFrame(next);
    }
  };
  frame = requestAnimationFrame(next);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}

export function videoCover(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
) {
  const aspect = targetWidth / Math.max(1, targetHeight);
  const width = Math.min(sourceWidth, sourceHeight * aspect);
  const height = Math.min(sourceHeight, sourceWidth / Math.max(0.001, aspect));
  return [
    (sourceWidth - width) / 2,
    (sourceHeight - height) / 2,
    width,
    height,
  ] as const;
}
