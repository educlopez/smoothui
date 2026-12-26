"use client";

import VideoModal from "@repo/smoothui/components/video-modal";

export default function VideoModalDemo() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8">
      <VideoModal
        captions={[
          {
            label: "English",
            src: "data:text/vtt,WEBVTT%0A%0A00:00:00.000%20--%3E%2000:00:08.000%0AComponents%20orbit%20the%20SmoothUI%20logo.",
            srcLang: "en",
          },
        ]}
        poster="/social/cosmos-plate.jpg"
        src="/social/cosmos-home.mp4"
        thumbnailAspect="1200/630"
        title="SmoothUI — Component orbit"
      />
    </div>
  );
}
