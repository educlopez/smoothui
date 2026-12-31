"use client";

import Logo from "@docs/components/logo";
import { Button } from "@docs/components/smoothbutton";
import { externalProps, SITE_SECTIONS } from "@docs/lib/site-links";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { IconMenuFill24, IconXmarkFill24 } from "nucleo-core-fill-24";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GithubStars } from "./github-stars";

interface MobileNavbarProps {
  className?: string;
}

export function MobileNavbar({ className }: MobileNavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = () => setIsOpen(false);

  // Close menu when clicking outside
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className={cn("mobile-navbar", className)}>
      <div className="mobile-navbar-header overlay-surface portfolio-float-surface rounded-lg border border-border bg-popover text-popover-foreground">
        <a className="flex gap-2" href="/">
          <Logo />
        </a>
        <Button
          aria-expanded={isOpen}
          aria-label="Toggle menu"
          className="mobile-menu-button"
          onClick={() => setIsOpen(!isOpen)}
          ref={buttonRef}
          size="icon"
          variant="ghost"
        >
          {isOpen ? (
            <IconXmarkFill24 size={20} />
          ) : (
            <IconMenuFill24 size={20} />
          )}
        </Button>
      </div>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            className="mobile-navbar-menu overlay-surface portfolio-float-surface bg-popover text-popover-foreground"
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, scale: 0.95, y: -10 }
            }
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: -10 }
            }
            ref={menuRef}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {SITE_SECTIONS.map(
              ({ featured, href, icon: Icon, id, more, title }, index) => (
                <motion.div
                  animate={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                  }
                  className="mobile-navbar-section"
                  data-nav-section={id}
                  initial={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
                  }
                  key={id}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { delay: 0.05 + index * 0.03, duration: 0.2 }
                  }
                >
                  {href ? (
                    <Link
                      className="mobile-navbar-link"
                      href={href}
                      onClick={close}
                    >
                      <Icon aria-hidden="true" size={16} />
                      {title}
                    </Link>
                  ) : (
                    <>
                      <div className="mobile-navbar-section-title">
                        <Icon aria-hidden="true" size={16} />
                        {title}
                      </div>
                      <div className="mobile-navbar-links">
                        {[...(featured ?? []), ...(more ?? [])].map((link) => (
                          <Link
                            className="mobile-navbar-link"
                            href={link.href}
                            key={link.href}
                            onClick={close}
                            {...externalProps(link)}
                          >
                            <link.icon aria-hidden="true" size={16} />
                            {link.title}
                          </Link>
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              ),
            )}

            <motion.div
              animate={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
              }
              className="mobile-navbar-footer"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { delay: 0.2, duration: 0.2 }
              }
            >
              <GithubStars />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
