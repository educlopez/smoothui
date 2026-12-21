"use client";

import { useEffect, useRef } from "react";
import {
  LogoContextMenuProvider,
  useLogoContextMenu,
} from "./logo-context-menu";
import { NavbarMark } from "./mascot/navbar-mark";

function LogoContent({ mark }: { mark: boolean }) {
  const { openMenu } = useLogoContextMenu();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const logo = ref.current;
    if (!logo) {
      return;
    }
    const target = logo.closest("a, button") ?? logo;
    const contextMenu = (event: Event) => {
      if (event instanceof MouseEvent) {
        openMenu(event);
      }
    };
    const keyboardMenu = (event: Event) => {
      if (
        !(
          event instanceof KeyboardEvent &&
          (event.key === "ContextMenu" ||
            (event.shiftKey && event.key === "F10"))
        )
      ) {
        return;
      }
      const rect = target.getBoundingClientRect();
      openMenu({
        clientX: rect.left,
        clientY: rect.bottom,
        preventDefault: () => event.preventDefault(),
      });
    };
    target.addEventListener("contextmenu", contextMenu);
    target.addEventListener("keydown", keyboardMenu);
    return () => {
      target.removeEventListener("contextmenu", contextMenu);
      target.removeEventListener("keydown", keyboardMenu);
    };
  }, [openMenu]);

  return (
    <span
      className="flex cursor-pointer items-center gap-2 border-none bg-transparent"
      ref={ref}
    >
      <NavbarMark compact={mark} />
      <span className="sr-only">SmoothUI</span>
    </span>
  );
}

export default function Logo({ mark = false }: { mark?: boolean }) {
  return (
    <LogoContextMenuProvider>
      <LogoContent mark={mark} />
    </LogoContextMenuProvider>
  );
}
