"use client";

import { useCopyToClipboard } from "@docs/hooks/use-copy-to-clipboard";
import { IconCheckFill24, IconCopy2Fill24 } from "nucleo-core-fill-24";
import { IconLinkedin, IconXTwitter } from "nucleo-social-media";

interface ShareButtonsProps {
  title: string;
  url: string;
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
  const { copyToClipboard, isCopied: copied, status } = useCopyToClipboard();
  const fullUrl = `https://smoothui.dev${url}`;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(title);

  const actionClass =
    "focus-ring state-transition grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground pointer-coarse:size-10";

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-sm">Share:</span>
      <a
        aria-label="Share on Twitter"
        className={actionClass}
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        rel="noopener noreferrer"
        target="_blank"
      >
        <IconXTwitter className="h-4 w-4" />
      </a>
      <a
        aria-label="Share on LinkedIn"
        className={actionClass}
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        rel="noopener noreferrer"
        target="_blank"
      >
        <IconLinkedin className="h-4 w-4" />
      </a>
      <button
        aria-label="Copy link"
        className={actionClass}
        onClick={() => copyToClipboard(fullUrl)}
        type="button"
      >
        {copied ? (
          <IconCheckFill24 className="h-4 w-4" />
        ) : (
          <IconCopy2Fill24 className="h-4 w-4" />
        )}
      </button>
      <span className="sr-only" role="status">
        {status}
      </span>
    </div>
  );
}
