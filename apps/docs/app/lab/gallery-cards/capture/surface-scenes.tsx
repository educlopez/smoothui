"use client";

import EmbossSurface from "@repo/smoothui/components/emboss-surface";
import Squircle from "@repo/smoothui/components/squircle";
import TiltCard from "@repo/smoothui/components/tilt-card";
import {
  SmoothTweet,
  TweetSkeleton,
} from "@repo/smoothui/components/tweet-card";
import Image from "next/image";
import { type ComponentProps, useEffect, useState } from "react";
import tweet from "./tweet-fixture.json";

const triggerClass =
  "focus-ring rounded-full bg-card px-3 py-2 text-sm outline-none hover:bg-secondary";

const sample: ComponentProps<typeof SmoothTweet>["tweet"] = {
  __typename: "Tweet",
  conversation_count: tweet.conversation_count,
  created_at: tweet.created_at,
  display_text_range: [
    tweet.display_text_range[0] ?? 0,
    tweet.display_text_range[1] ?? tweet.text.length,
  ],
  edit_control: tweet.edit_control,
  entities: { hashtags: [], symbols: [], urls: [], user_mentions: [] },
  favorite_count: tweet.favorite_count,
  id_str: tweet.id_str,
  isEdited: tweet.isEdited,
  isStaleEdit: tweet.isStaleEdit,
  lang: tweet.lang,
  news_action_type: "conversation",
  text: tweet.text,
  user: {
    id_str: tweet.user.id_str,
    is_blue_verified: tweet.user.is_blue_verified,
    name: tweet.user.name,
    profile_image_shape: "Circle",
    profile_image_url_https: tweet.user.profile_image_url_https,
    screen_name: tweet.user.screen_name,
    verified: tweet.user.verified,
  },
};

function TweetScene() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="w-full max-w-sm">
      {loaded ? <SmoothTweet tweet={sample} /> : <TweetSkeleton />}
    </div>
  );
}

export function SurfaceScene({ slug }: { slug: string }) {
  const [changed, setChanged] = useState(false);
  const toggle = () => setChanged((value) => !value);

  if (slug === "tweet-card") {
    return <TweetScene />;
  }

  if (slug === "tilt-card") {
    return (
      <div data-gallery-tilt="">
        <TiltCard
          className="aspect-[4/3] w-72 overflow-hidden rounded-2xl"
          glareOpacity={0.45}
          maxTilt={22}
          parallax
          scale={1.08}
        >
          <Image
            alt="Dunes at dusk"
            className="scale-110 object-cover"
            data-tilt-depth="0.25"
            fill
            sizes="288px"
            src="/hero/pink-dunes.jpg"
            unoptimized
          />
        </TiltCard>
      </div>
    );
  }

  if (slug === "emboss-surface") {
    return (
      <div className="flex flex-col items-center gap-4">
        <EmbossSurface
          className="grid min-h-36 w-60 place-items-center rounded-2xl"
          depth={3}
          variant={changed ? "deboss" : "emboss"}
        >
          <p className="font-semibold text-3xl">Studio</p>
        </EmbossSurface>
        <button className={triggerClass} onClick={toggle} type="button">
          Reverse relief
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <Squircle
        className="size-44 bg-brand"
        radius={changed ? 74 : 28}
        smoothing={changed ? 1 : 0}
      />
      <button className={triggerClass} onClick={toggle} type="button">
        Smooth corners
      </button>
    </div>
  );
}
