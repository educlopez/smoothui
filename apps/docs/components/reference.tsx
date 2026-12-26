import Image from "next/image";
import { IconBooksFill24, IconSparkleFill24 } from "nucleo-core-fill-24";

interface ReferenceProps {
  sources: string[];
}

const getHostname = (url: string): string | null => {
  if (url.startsWith("/")) {
    return new URL(url, "https://smoothui.dev").hostname.replace("www.", "");
  }

  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname.replace("www.", "");
  } catch {
    return null;
  }
};

const getSourceName = (url: string) => {
  if (url.startsWith("/")) {
    return url.replace("/components/", "");
  }

  // Handle invalid URLs gracefully
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    // If it's not a valid URL, return the string as-is
    return url;
  }
};

export const Reference = ({ sources }: ReferenceProps) => (
  <div className="not-prose mt-6 flex flex-col gap-2">
    <div className="flex items-center gap-2">
      <IconSparkleFill24 className="size-4 text-muted-foreground" />
      <p className="text-muted-foreground text-sm">Inspired by</p>
    </div>
    <div className="flex flex-col gap-2 pl-3.5">
      {sources.map((url) => {
        const isValidUrl = url.startsWith("http") || url.startsWith("/");
        const hostname = getHostname(url);
        const sourceName = getSourceName(url);

        return (
          <div
            className="inline-flex items-center gap-1.5 text-muted-foreground text-sm"
            key={url}
          >
            {hostname ? (
              <Image
                alt=""
                className="h-3.5 w-3.5 overflow-hidden rounded-sm object-cover"
                draggable={false}
                height={14}
                src={`https://img.logo.dev/${hostname}?token=${process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN}&size=14&retina=true`}
                width={14}
              />
            ) : (
              <IconBooksFill24 className="size-3.5 text-muted-foreground" />
            )}
            {isValidUrl ? (
              <a
                className="focus-ring state-transition rounded-sm outline-none hover:text-foreground"
                href={url}
                rel="noopener"
                target="_blank"
              >
                {sourceName}
              </a>
            ) : (
              <span>{sourceName}</span>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
