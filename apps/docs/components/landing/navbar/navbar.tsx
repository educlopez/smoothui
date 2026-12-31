"use client";

import { useIsMobile } from "@repo/shadcn-ui/hooks/use-mobile";
import { GithubStars } from "./github-stars";
import { MobileNavbar } from "./mobile-navbar";
import { FloatingSiteMenu } from "./site-menu";
import { useScrolled } from "./use-scrolled";

interface NavbarProps {
  className?: string;
}

export default function Navbar({ className }: NavbarProps) {
  const scrolled = useScrolled();
  const isMobile = useIsMobile();

  // Show mobile navbar on mobile devices
  if (isMobile) {
    return <MobileNavbar className={className} />;
  }

  return (
    <FloatingSiteMenu
      className={className}
      end={<GithubStars />}
      foldedEnd={<GithubStars compact />}
      scrolled={scrolled}
    />
  );
}
