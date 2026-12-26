"use client";

import { useEffect, useRef, useState } from "react";

export function useCopyToClipboard({
  timeout = 2000,
  onCopy,
}: {
  timeout?: number;
  onCopy?: () => void;
} = {}) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copyToClipboard = async (value: string) => {
    if (!value || typeof window === "undefined") {
      return;
    }
    let success = false;
    try {
      await navigator.clipboard.writeText(value);
      success = true;
    } catch {
      // The API is unavailable in insecure contexts and can reject permission.
    }
    setResult(success ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(null), timeout);
    if (success) {
      onCopy?.();
    }
  };

  const messages = {
    copied: "Copied to clipboard",
    failed: "Could not copy. Check clipboard permissions.",
  };
  return {
    copyToClipboard,
    isCopied: result === "copied",
    status: result ? messages[result] : "",
  };
}
