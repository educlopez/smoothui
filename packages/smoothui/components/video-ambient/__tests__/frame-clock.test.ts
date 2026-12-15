import { expect, it, vi } from "vitest";
import { sampleVideoFrames, videoCover } from "../frame-clock";

it("samples decoded frames at the requested rate, skips repeated media time and cancels pending work", () => {
  const video = document.createElement("video");
  let next: VideoFrameRequestCallback | undefined;
  let id = 0;
  Object.assign(video, {
    cancelVideoFrameCallback: vi.fn(),
    requestVideoFrameCallback: (callback: VideoFrameRequestCallback) => {
      next = callback;
      return ++id;
    },
  });
  const sample = vi.fn();
  const dispose = sampleVideoFrames(video, 10, sample);
  const frame = (now: number, mediaTime: number) =>
    next?.(now, { mediaTime } as VideoFrameCallbackMetadata);
  frame(0, 0);
  frame(35, 0.03);
  frame(101, 0);
  expect(sample).toHaveBeenCalledTimes(1);
  frame(115, 0.11);
  frame(206, 0.2);
  expect(sample).toHaveBeenCalledTimes(3);
  dispose();
  expect(video.cancelVideoFrameCallback).toHaveBeenCalledExactlyOnceWith(id);
  frame(450, 0.45);
  expect(sample).toHaveBeenCalledTimes(3);
});

it("takes the same center crop as object-fit cover", () => {
  expect(videoCover(1920, 1080, 200, 200)).toEqual([420, 0, 1080, 1080]);
  expect(videoCover(960, 960, 480, 240)).toEqual([0, 240, 960, 480]);
});
