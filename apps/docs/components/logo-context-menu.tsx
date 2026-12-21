"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { IconVolume2Fill24 } from "nucleo-core-fill-24";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { MARK } from "./mascot/silhouette";

// SVG content for copying
const LOGOMARK_SVG = `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
<path fill-rule="evenodd" d="${MARK}" fill="currentColor"/>
</svg>`;

const WORDMARK_SVG = `<svg width="328" height="82" viewBox="0 0 327.56 82" fill="none" xmlns="http://www.w3.org/2000/svg">
<path fill-rule="evenodd" d="M41.97 0.96C42.32 0.15 43.26 -0.21 44.08 0.13L46.21 1.05C46.27 1.07 46.33 1.10 46.38 1.14L59.71 6.89C60.52 7.24 60.90 8.19 60.54 9.00L59.62 11.14C59.27 11.95 58.33 12.32 57.51 11.97L45.48 6.78L42.24 14.28C49.50 18.35 54.71 25.64 55.91 34.22H58.11V44.73H52.97L52.89 45.32L51.11 59.23C50.64 62.93 50.27 66.64 49.79 70.34C49.58 71.95 49.46 73.68 49.06 75.25C48.90 75.65 48.70 76.02 48.44 76.37C45.80 79.84 39.31 80.98 35.19 81.55C33.07 81.86 30.93 82.01 28.79 81.99C24.00 81.93 15.18 80.69 11.34 77.74C10.48 77.09 9.69 76.28 9.36 75.24C9.05 74.27 8.99 73.13 8.85 72.12L8.01 66.08L5.17 44.73H0.0V34.22H2.06C3.91 21.00 15.26 10.84 28.98 10.84C31.83 10.84 34.58 11.27 37.16 12.09L41.97 0.96ZM16.89 30.65H22.67V51.19H16.89V30.65ZM35.35 30.65H41.13V51.19H35.35V30.65Z" fill="currentColor"/>
<path d="M111.95 55.50Q111.95 59.70 109.66 62.90Q107.37 66.10 103.33 67.89Q99.28 69.67 94.00 69.67Q91.70 69.67 89.22 69.11Q86.74 68.54 84.43 67.34Q82.12 66.13 80.30 64.26Q78.48 62.39 77.52 59.77Q77.08 58.62 77.29 57.97Q77.50 57.32 78.49 56.68Q78.68 56.55 78.83 56.46Q78.98 56.37 79.09 56.27Q79.21 56.18 79.34 56.10Q79.47 56.01 79.64 55.90Q79.81 55.79 80.02 55.63Q81.15 54.83 82.02 54.99Q82.89 55.15 83.83 56.16Q85.31 58.08 86.97 59.40Q88.64 60.72 90.46 61.41Q92.28 62.11 94.22 62.11Q96.74 62.11 98.68 61.37Q100.62 60.63 101.74 59.32Q102.86 58.02 102.86 56.33Q102.86 54.37 100.84 52.85Q98.81 51.33 94.81 50.47L90.22 49.50Q85.99 48.60 83.06 46.77Q80.13 44.95 78.60 42.43Q77.08 39.91 77.08 36.93Q77.08 32.97 79.24 29.88Q81.40 26.79 85.22 25.02Q89.03 23.25 93.97 23.25Q97.53 23.25 100.58 24.19Q103.63 25.12 105.92 27.01Q108.22 28.89 109.54 31.75Q109.82 32.33 109.95 32.85Q110.07 33.37 109.89 33.89Q109.70 34.40 109.05 34.95Q108.80 35.15 108.64 35.30Q108.48 35.44 108.33 35.55Q108.19 35.66 108.03 35.79Q107.86 35.91 107.61 36.11Q106.99 36.60 106.45 36.76Q105.90 36.92 105.36 36.69Q104.82 36.45 104.16 35.81Q102.77 34.29 101.25 33.18Q99.73 32.06 97.94 31.44Q96.14 30.83 93.97 30.83Q91.76 30.83 89.96 31.57Q88.17 32.32 87.11 33.60Q86.05 34.88 86.05 36.53Q86.05 37.71 86.90 38.74Q87.75 39.78 89.50 40.60Q91.25 41.42 93.90 42.01L98.23 42.92Q101.63 43.64 104.20 44.84Q106.77 46.04 108.50 47.66Q110.22 49.28 111.08 51.26Q111.95 53.24 111.95 55.50ZM116.20 69.23Q114.61 69.23 113.89 68.51Q113.17 67.79 113.17 66.18V40.31Q113.17 38.77 113.85 38.07Q114.54 37.36 116.09 37.36Q116.42 37.36 116.67 37.36Q116.92 37.36 117.16 37.36Q117.39 37.36 117.60 37.36Q117.81 37.36 118.05 37.36Q118.30 37.36 118.66 37.36Q120.24 37.36 120.94 38.09Q121.64 38.81 121.60 40.40L121.56 43.09Q122.92 40.22 125.51 38.60Q128.11 36.99 131.01 36.99Q134.16 36.99 136.75 38.59Q139.34 40.20 140.27 42.75Q141.46 40.19 144.13 38.59Q146.80 36.99 150.02 36.99Q153.00 36.99 155.40 38.40Q157.79 39.82 159.19 42.38Q160.59 44.95 160.59 48.39V66.20Q160.59 67.79 159.86 68.51Q159.14 69.23 157.55 69.23Q157.18 69.23 156.91 69.23Q156.64 69.23 156.44 69.23Q156.23 69.23 156.03 69.23Q155.82 69.23 155.55 69.23Q155.27 69.23 154.91 69.23Q153.33 69.23 152.60 68.52Q151.87 67.80 151.87 66.20V49.99Q151.87 47.31 150.33 45.79Q148.79 44.26 146.57 44.26Q144.97 44.26 143.73 45.04Q142.48 45.82 141.77 47.18Q141.07 48.53 141.07 50.25V66.30Q141.07 67.85 140.37 68.54Q139.67 69.23 138.15 69.23Q137.80 69.23 137.54 69.23Q137.28 69.23 137.08 69.23Q136.88 69.23 136.68 69.23Q136.47 69.23 136.21 69.23Q135.94 69.23 135.61 69.23Q134.07 69.23 133.37 68.55Q132.67 67.87 132.67 66.30V49.72Q132.67 47.36 131.20 45.81Q129.74 44.26 127.48 44.26Q125.93 44.26 124.66 45.06Q123.40 45.86 122.65 47.29Q121.90 48.72 121.90 50.66V66.18Q121.90 67.79 121.18 68.51Q120.45 69.23 118.84 69.23Q118.48 69.23 118.23 69.23Q117.98 69.23 117.75 69.23Q117.52 69.23 117.29 69.23Q117.07 69.23 116.83 69.23Q116.58 69.23 116.20 69.23ZM193.81 53.30Q193.81 56.76 192.59 59.74Q191.36 62.73 189.18 64.95Q186.99 67.18 184.05 68.42Q181.11 69.66 177.69 69.66Q174.27 69.66 171.34 68.42Q168.42 67.18 166.22 64.95Q164.02 62.73 162.80 59.74Q161.58 56.76 161.58 53.30Q161.58 49.85 162.80 46.86Q164.02 43.86 166.22 41.63Q168.42 39.39 171.34 38.14Q174.27 36.88 177.69 36.88Q181.11 36.88 184.05 38.14Q186.99 39.39 189.18 41.63Q191.36 43.86 192.59 46.86Q193.81 49.85 193.81 53.30ZM170.11 53.34Q170.11 55.89 171.10 57.89Q172.09 59.89 173.80 61.04Q175.52 62.18 177.69 62.18Q179.86 62.18 181.57 61.02Q183.27 59.87 184.27 57.87Q185.27 55.87 185.27 53.34Q185.27 50.75 184.27 48.72Q183.27 46.70 181.57 45.55Q179.86 44.40 177.69 44.40Q175.54 44.40 173.83 45.55Q172.11 46.70 171.11 48.72Q170.11 50.75 170.11 53.34ZM225.68 53.30Q225.68 56.76 224.45 59.74Q223.23 62.73 221.04 64.95Q218.86 67.18 215.92 68.42Q212.98 69.66 209.56 69.66Q206.13 69.66 203.21 68.42Q200.29 67.18 198.09 64.95Q195.89 62.73 194.67 59.74Q193.45 56.76 193.45 53.30Q193.45 49.85 194.67 46.86Q195.89 43.86 198.09 41.63Q200.29 39.39 203.21 38.14Q206.13 36.88 209.56 36.88Q212.98 36.88 215.92 38.14Q218.86 39.39 221.04 41.63Q223.23 43.86 224.45 46.86Q225.68 49.85 225.68 53.30ZM201.97 53.34Q201.97 55.89 202.96 57.89Q203.95 59.89 205.67 61.04Q207.39 62.18 209.56 62.18Q211.73 62.18 213.43 61.02Q215.14 59.87 216.14 57.87Q217.14 55.87 217.14 53.34Q217.14 50.75 216.14 48.72Q215.14 46.70 213.43 45.55Q211.73 44.40 209.56 44.40Q207.41 44.40 205.69 45.55Q203.98 46.70 202.97 48.72Q201.97 50.75 201.97 53.34ZM244.24 37.72Q245.53 37.72 246.12 38.30Q246.70 38.87 246.70 40.19Q246.70 40.45 246.70 40.67Q246.70 40.88 246.70 41.06Q246.70 41.23 246.70 41.39Q246.70 41.56 246.70 41.77Q246.70 41.98 246.70 42.28Q246.70 43.57 246.12 44.14Q245.53 44.71 244.24 44.71H239.28V59.81Q239.28 61.14 240.00 61.82Q240.71 62.49 242.22 62.57Q242.38 62.57 242.85 62.56Q243.32 62.55 243.70 62.55Q244.47 62.52 245.01 62.75Q245.55 62.98 245.85 63.50Q246.15 64.02 246.18 64.86Q246.18 65.11 246.19 65.32Q246.20 65.52 246.20 65.69Q246.21 65.87 246.21 66.02Q246.21 66.18 246.22 66.39Q246.23 66.60 246.23 66.87Q246.26 67.67 246.09 68.19Q245.93 68.70 245.45 68.98Q244.98 69.25 244.07 69.32Q243.24 69.41 242.39 69.43Q241.54 69.46 240.71 69.46Q235.95 69.46 233.24 67.42Q230.53 65.38 230.53 61.41V44.71H226.34Q225.03 44.71 224.45 44.14Q223.88 43.57 223.88 42.27Q223.88 41.99 223.88 41.77Q223.88 41.56 223.88 41.38Q223.88 41.20 223.88 41.04Q223.88 40.88 223.88 40.67Q223.88 40.45 223.88 40.18Q223.88 38.87 224.45 38.30Q225.03 37.72 226.34 37.72H230.53V30.36Q230.53 28.73 231.25 28.01Q231.97 27.29 233.59 27.29Q233.94 27.29 234.20 27.29Q234.46 27.29 234.68 27.29Q234.91 27.29 235.13 27.29Q235.35 27.29 235.61 27.29Q235.87 27.29 236.22 27.29Q237.84 27.29 238.56 28.01Q239.28 28.73 239.28 30.36V37.72H244.24ZM262.26 44.68Q260.47 44.68 259.08 45.55Q257.69 46.41 256.88 48.05Q256.07 49.69 256.07 52.03V66.19Q256.07 67.79 255.35 68.51Q254.63 69.23 253.01 69.23Q252.65 69.23 252.40 69.23Q252.15 69.23 251.93 69.23Q251.70 69.23 251.49 69.23Q251.27 69.23 251.01 69.23Q250.75 69.23 250.41 69.23Q248.78 69.23 248.06 68.51Q247.34 67.79 247.34 66.18V25.21Q247.34 23.58 248.06 22.86Q248.79 22.14 250.41 22.14Q250.76 22.14 251.02 22.14Q251.28 22.14 251.52 22.14Q251.75 22.14 251.96 22.14Q252.17 22.14 252.43 22.14Q252.69 22.14 253.05 22.14Q254.67 22.14 255.39 22.86Q256.12 23.58 256.12 25.21V42.31Q257.85 39.83 260.34 38.40Q262.83 36.97 265.81 36.97Q269.02 36.97 271.51 38.51Q273.99 40.06 275.38 42.87Q276.77 45.68 276.77 49.47V66.21Q276.77 67.79 276.05 68.51Q275.33 69.23 273.74 69.23Q273.40 69.23 273.13 69.23Q272.86 69.23 272.66 69.23Q272.45 69.23 272.22 69.23Q271.99 69.23 271.72 69.23Q271.46 69.23 271.13 69.23Q269.51 69.23 268.79 68.52Q268.07 67.80 268.07 66.20V51.12Q268.07 49.15 267.34 47.69Q266.62 46.23 265.31 45.45Q264.00 44.68 262.26 44.68ZM315.86 53.31Q315.86 58.03 313.51 61.73Q311.16 65.43 307.03 67.56Q302.90 69.69 297.55 69.69Q292.20 69.69 288.07 67.56Q283.94 65.43 281.59 61.73Q279.25 58.02 279.25 53.31V26.81Q279.25 25.17 279.99 24.42Q280.73 23.67 282.39 23.67Q282.74 23.67 283.01 23.67Q283.28 23.67 283.50 23.67Q283.73 23.67 283.95 23.67Q284.17 23.67 284.44 23.67Q284.70 23.67 285.07 23.67Q286.72 23.67 287.45 24.42Q288.19 25.17 288.19 26.81V52.59Q288.19 55.19 289.41 57.24Q290.63 59.30 292.75 60.50Q294.86 61.70 297.56 61.70Q300.30 61.70 302.41 60.50Q304.52 59.31 305.72 57.25Q306.92 55.19 306.92 52.59V26.81Q306.92 25.17 307.65 24.42Q308.38 23.67 310.06 23.67Q310.41 23.67 310.67 23.67Q310.93 23.67 311.16 23.67Q311.40 23.67 311.62 23.67Q311.85 23.67 312.11 23.67Q312.37 23.67 312.71 23.67Q314.39 23.67 315.12 24.42Q315.86 25.17 315.86 26.81V53.31ZM324.34 23.67Q326.05 23.67 326.80 24.44Q327.56 25.21 327.56 26.90V66.03Q327.56 67.73 326.80 68.48Q326.04 69.23 324.34 69.23Q323.97 69.23 323.69 69.23Q323.41 69.23 323.18 69.23Q322.95 69.23 322.73 69.23Q322.51 69.23 322.23 69.23Q321.95 69.23 321.61 69.23Q319.88 69.23 319.12 68.48Q318.35 67.73 318.35 66.03V26.90Q318.35 25.21 319.11 24.44Q319.87 23.67 321.59 23.67Q321.94 23.67 322.22 23.67Q322.51 23.67 322.74 23.67Q322.97 23.67 323.19 23.67Q323.42 23.67 323.70 23.67Q323.97 23.67 324.34 23.67Z" fill="currentColor"/>
</svg>`;

type ContextMenuTrigger = Pick<
  MouseEvent,
  "clientX" | "clientY" | "preventDefault"
>;

interface LogoContextMenuContextValue {
  closeMenu: () => void;
  isOpen: boolean;
  openMenu: (e: ContextMenuTrigger) => void;
  position: { x: number; y: number };
}

const LogoContextMenuContext =
  createContext<LogoContextMenuContextValue | null>(null);

export function LogoContextMenuProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const openMenu = useCallback((e: ContextMenuTrigger) => {
    e.preventDefault();
    setPosition({ x: e.clientX, y: e.clientY });
    setIsOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <LogoContextMenuContext.Provider
      value={{ closeMenu, isOpen, openMenu, position }}
    >
      {children}
      <LogoContextMenuPopup />
    </LogoContextMenuContext.Provider>
  );
}

export function useLogoContextMenu() {
  const context = useContext(LogoContextMenuContext);
  if (!context) {
    throw new Error(
      "useLogoContextMenu must be used within LogoContextMenuProvider",
    );
  }
  return context;
}

function LogoContextMenuPopup() {
  const context = useContext(LogoContextMenuContext);
  const menuRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isOpen = context?.isOpen ?? false;
  const position = context?.position ?? { x: 0, y: 0 };
  const closeMenu = context?.closeMenu ?? (() => undefined);

  // Close menu when clicking outside
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, closeMenu]);

  if (!(mounted && context)) {
    return null;
  }

  const handleMenuClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const playPronunciation = (e: React.MouseEvent) => {
    handleMenuClick(e);
    const audio = new Audio("/smoothui-pronunciation.mp3");
    audio.play();
    closeMenu();
  };

  const copyToClipboard = async (e: React.MouseEvent, content: string) => {
    handleMenuClick(e);
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      // Silently fail - clipboard API may not be available in all contexts
    }
    closeMenu();
  };

  const downloadAll = async (e: React.MouseEvent) => {
    handleMenuClick(e);
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();

    // Add SVG files
    zip.file("smoothui-symbol.svg", LOGOMARK_SVG);
    zip.file("smoothui-wordmark.svg", WORDMARK_SVG);

    // Generate and download zip
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "smoothui-logos.zip";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    closeMenu();
  };

  // Adjust position to stay within viewport
  const adjustedPosition = { ...position };
  if (typeof window !== "undefined") {
    const menuWidth = 220;
    const menuHeight = 220;
    if (position.x + menuWidth > window.innerWidth) {
      adjustedPosition.x = window.innerWidth - menuWidth - 16;
    }
    if (position.y + menuHeight > window.innerHeight) {
      adjustedPosition.y = window.innerHeight - menuHeight - 16;
    }
  }

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          animate={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
          }
          className={cn(
            "fixed z-[100] min-w-[220px] rounded-lg bg-popover p-1 shadow-xl ring-1 ring-border",
          )}
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.95, y: -4 }
          }
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.95, y: -4 }
          }
          ref={menuRef}
          style={{
            left: adjustedPosition.x,
            top: adjustedPosition.y,
          }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { bounce: 0, duration: 0.2, type: "spring" }
          }
        >
          {/* Pronunciation Section */}
          <div className="border-border border-b py-1">
            <button
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-popover-foreground transition-colors hover:bg-muted"
              onClick={(e) => playPronunciation(e)}
              type="button"
            >
              <span className="font-medium">/smooth-yoo-eye/</span>
              <IconVolume2Fill24
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
            </button>
          </div>

          {/* Copy Options */}
          <div className="border-border border-b py-1">
            <button
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-popover-foreground text-sm transition-colors hover:bg-muted"
              onClick={(e) => copyToClipboard(e, LOGOMARK_SVG)}
              type="button"
            >
              <span>Copy Symbol</span>
              <span className="text-muted-foreground text-xs">svg</span>
            </button>
            <button
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-popover-foreground text-sm transition-colors hover:bg-muted"
              onClick={(e) => copyToClipboard(e, WORDMARK_SVG)}
              type="button"
            >
              <span>Copy Wordmark</span>
              <span className="text-muted-foreground text-xs">svg</span>
            </button>
          </div>

          {/* Download All */}
          <div className="pt-1">
            <button
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-popover-foreground text-sm transition-colors hover:bg-muted"
              onClick={(e) => downloadAll(e)}
              type="button"
            >
              <span>Download all</span>
              <span className="text-muted-foreground text-xs">zip</span>
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
