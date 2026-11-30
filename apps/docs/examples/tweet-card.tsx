"use client";

import { ClientTweetCard, TweetSkeleton } from "@repo/smoothui/components";

export default function TweetCardDemo() {
  return (
    <div className="mx-auto w-full max-w-md px-4">
      <ClientTweetCard fallback={<TweetSkeleton />} id="1944804313156419771" />
    </div>
  );
}
