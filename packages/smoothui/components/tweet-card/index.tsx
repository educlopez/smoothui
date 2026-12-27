import { cn } from "@repo/smoothui-utils";
import { Suspense } from "react";
import { type EnrichedTweet, enrichTweet, type TweetProps } from "react-tweet";
import { getTweet, type Tweet } from "react-tweet/api";
import Avatar from "../avatar";

interface IconProps {
  className?: string;
  [key: string]: unknown;
}

const ExternalLink = ({ className, ...props }: IconProps) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    height="16"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
    width="16"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" x2="21" y1="14" y2="3" />
  </svg>
);

export const truncate = (str: string | null, length: number) => {
  if (!str || str.length <= length) {
    return str;
  }
  return `${str.slice(0, length - 3)}...`;
};

const Skeleton = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("rounded-md bg-muted", className)} {...props} />
);

export const TweetSkeleton = ({
  className,
  ...props
}: {
  className?: string;
  [key: string]: unknown;
}) => (
  <div
    className={cn(
      "flex size-full max-h-max min-w-72 flex-col gap-2 rounded-xl border p-4",
      className,
    )}
    {...props}
  >
    <div className="flex flex-row gap-2">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <Skeleton className="h-10 w-full" />
    </div>
    <Skeleton className="h-20 w-full" />
  </div>
);

export const TweetNotFound = ({
  className,
  ...props
}: {
  className?: string;
  [key: string]: unknown;
}) => (
  <div
    className={cn(
      "flex size-full flex-col items-center justify-center gap-2 rounded-lg border p-4",
      className,
    )}
    {...props}
  >
    <p role="status">Tweet not found</p>
  </div>
);

export const TweetHeader = ({
  tweet,
  avatarRounded = "rounded",
}: {
  tweet: EnrichedTweet;
  avatarRounded?: string;
}) => (
  <div className="flex min-w-0 items-center gap-2">
    <a
      aria-label={`View @${tweet.user.screen_name} profile`}
      className={cn(
        "focus-ring inline-flex shrink-0 outline-none",
        avatarRounded,
      )}
      href={tweet.user.url}
      rel="noreferrer"
      target="_blank"
    >
      <Avatar
        alt={tweet.user.name}
        className={avatarRounded}
        fallback={tweet.user.screen_name.slice(0, 1).toUpperCase()}
        size="lg"
        src={tweet.user.profile_image_url_https}
      />
    </a>
    <div className="min-w-0">
      <p className="truncate font-semibold text-foreground text-sm tracking-tighter 2xl:text-base">
        {tweet.user.name}
      </p>
      <p className="truncate text-muted-foreground text-xs 2xl:text-sm">
        @{truncate(tweet.user.screen_name, 16)}
      </p>
    </div>
  </div>
);

export const TweetBody = ({ tweet }: { tweet: EnrichedTweet }) => (
  <blockquote className="flex-1">
    <p className="text-balance text-foreground text-sm tracking-tight 2xl:text-base">
      {tweet.entities
        .map((entity, pos) => ({
          entity,
          id: `${entity.type}-${pos}-${entity.text.slice(0, 10)}`,
        }))
        .map(({ entity, id }) => {
          switch (entity.type) {
            case "url":
            case "symbol":
            case "hashtag":
            case "mention":
              return (
                <a
                  className="focus-ring state-transition rounded-sm text-foreground underline underline-offset-2 outline-none hover:text-brand-ink"
                  href={entity.href}
                  key={id}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span>{entity.text}</span>
                </a>
              );
            case "text":
              return (
                <span className="text-foreground" key={id}>
                  {entity.text}
                </span>
              );
            default:
              return null;
          }
        })}
    </p>
  </blockquote>
);

/** Link-card data the syndication API returns but react-tweet does not type. */
interface TweetWithCard {
  card?: {
    binding_values?: {
      thumbnail_image_large?: { image_value?: { url?: string } };
    };
  };
}

const getCardThumbnail = (tweet: EnrichedTweet & TweetWithCard) =>
  tweet.card?.binding_values?.thumbnail_image_large?.image_value?.url;

export const TweetMedia = ({ tweet }: { tweet: EnrichedTweet }) => {
  const hasVideo =
    tweet.video &&
    Array.isArray(tweet.video.variants) &&
    tweet.video.variants.length > 0;
  const hasPhotos = tweet.photos && tweet.photos.length > 0;
  const cardThumbnail = getCardThumbnail(tweet);

  if (!(hasVideo || hasPhotos || cardThumbnail)) {
    return null;
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {hasVideo && tweet.video ? (
        <video
          autoPlay
          className="w-full rounded-xl border shadow-sm"
          loop
          muted
          playsInline
          poster={tweet.video.poster}
        >
          <source src={tweet.video.variants[0].src} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      ) : null}
      {hasPhotos && tweet.photos
        ? (() => {
            const { photos } = tweet;
            return (
              <div className="relative grid w-full gap-2">
                {photos.length === 1 && (
                  <img
                    alt={tweet.text}
                    className="w-full rounded-xl border object-cover shadow-sm"
                    draggable={false}
                    height={photos[0].height}
                    key={photos[0].url}
                    src={photos[0].url}
                    title={`Photo by ${tweet.user.name}`}
                    width={photos[0].width}
                  />
                )}
                {photos.length === 2 && (
                  <div className="grid grid-cols-2 gap-2">
                    {photos.map((photo) => (
                      <img
                        alt={tweet.text}
                        className="w-full rounded-xl border object-cover shadow-sm"
                        draggable={false}
                        height={photo.height}
                        key={photo.url}
                        src={photo.url}
                        title={`Photo by ${tweet.user.name}`}
                        width={photo.width}
                      />
                    ))}
                  </div>
                )}
                {photos.length >= 3 && (
                  <div className="grid grid-cols-2 gap-2">
                    {photos.slice(0, 4).map((photo, index) => (
                      <img
                        alt={tweet.text}
                        className={cn(
                          "w-full rounded-xl border object-cover shadow-sm",
                          index === 0 && photos.length > 3 && "row-span-2",
                        )}
                        draggable={false}
                        height={photo.height}
                        key={photo.url}
                        src={photo.url}
                        title={`Photo by ${tweet.user.name}`}
                        width={photo.width}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })()
        : null}
      {!(hasVideo || hasPhotos) && cardThumbnail && (
        <img
          alt={tweet.text}
          className="w-full rounded-xl border object-cover shadow-sm"
          draggable={false}
          src={cardThumbnail}
        />
      )}
    </div>
  );
};

const entityList = <T,>(value: T[] | undefined): T[] =>
  Array.isArray(value) ? value : [];

// react-tweet's enrichTweet walks hashtags, mentions, urls, and symbols
// with for...of, including on quoted_tweet. The syndication API omits
// those arrays (entities can be {}), which throws "entities is not iterable".
const iterableEntities = (
  entities: Tweet["entities"] | undefined,
): Tweet["entities"] => ({
  hashtags: entityList(entities?.hashtags),
  symbols: entityList(entities?.symbols),
  urls: entityList(entities?.urls),
  user_mentions: entityList(entities?.user_mentions),
  ...(Array.isArray(entities?.media) ? { media: entities.media } : {}),
});

const withIterableEntities = (tweet: Tweet): Tweet => ({
  ...tweet,
  entities: iterableEntities(tweet.entities),
  ...(tweet.quoted_tweet
    ? {
        quoted_tweet: {
          ...tweet.quoted_tweet,
          entities: iterableEntities(tweet.quoted_tweet.entities),
        },
      }
    : {}),
});

export const SmoothTweet = ({
  tweet,
  className,
  userInfoPosition = "bottom",
  avatarRounded = "rounded",
  ...props
}: {
  tweet: Tweet;
  className?: string;
  userInfoPosition?: "top" | "bottom";
  avatarRounded?: string;
}) => {
  const enrichedTweet = enrichTweet(withIterableEntities(tweet));
  const userInfo = (
    <div className="flex w-full items-center justify-between gap-2">
      <TweetHeader avatarRounded={avatarRounded} tweet={enrichedTweet} />
      <a
        aria-label="Open tweet in new tab"
        className="focus-ring state-transition grid pointer-coarse:size-10 size-8 shrink-0 place-items-center rounded-full border border-border bg-primary text-primary-foreground opacity-0 pointer-coarse:opacity-100 outline-none hover:bg-muted focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
        href={enrichedTweet.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        <ExternalLink aria-hidden="true" className="size-4" />
      </a>
    </div>
  );
  const content = (
    <div className="flex w-full flex-col gap-4">
      <TweetMedia tweet={enrichedTweet} />
      {userInfoPosition === "bottom" && userInfo}
    </div>
  );

  return (
    <article
      className={cn(
        "group !p-6 relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-(--sui-panel-radius) border border-border bg-card lg:gap-8",
        className,
      )}
      data-tweet
      {...props}
    >
      {userInfoPosition === "top" && userInfo}
      <TweetBody tweet={enrichedTweet} />
      {content}
    </article>
  );
};

/**
 * TweetCard (Server Side Only)
 */
export type TweetCardProps = TweetProps & {
  className?: string;
  userInfoPosition?: "top" | "bottom";
  avatarRounded?: string;
};

export const TweetCard = async ({
  id,
  components,
  fallback = <TweetSkeleton />,
  onError,
  ...props
}: TweetCardProps) => {
  const tweet = id
    ? await getTweet(id).catch((err) => {
        if (onError) {
          onError(err);
        } else {
          console.error(err);
        }
      })
    : undefined;

  if (!tweet) {
    const NotFound = components?.TweetNotFound || TweetNotFound;
    return <NotFound {...props} />;
  }

  return (
    <Suspense fallback={fallback}>
      <SmoothTweet tweet={tweet} {...props} />
    </Suspense>
  );
};

export { ClientTweetCard } from "./client";
export default TweetCard;
