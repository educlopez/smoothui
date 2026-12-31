"use client";

import { LibraryPreview } from "@docs/components/illustrations/library-preview";
import {
  Content as NavigationMenuContent,
  Item as NavigationMenuItem,
  Link as NavigationMenuLink,
  List as NavigationMenuList,
  Root as NavigationMenuRoot,
  Trigger as NavigationMenuTrigger,
  Viewport as NavigationMenuViewport,
} from "@radix-ui/react-navigation-menu";
import Logo from "@docs/components/logo";
import {
  externalProps,
  type FeaturedLink,
  SITE_SECTIONS,
  type SiteLink,
  type SiteSection,
} from "@docs/lib/site-links";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

import "./floating-navbar.css";

const isCurrentSection = ({ paths }: SiteSection, pathname: string) =>
  paths.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
  undefined;

const isMouseClick = ({ nativeEvent }: React.MouseEvent) =>
  nativeEvent instanceof PointerEvent && nativeEvent.pointerType === "mouse";

interface SiteMenuProps {
  className?: string;
  /** Rendered beside the list, inside the same landmark. */
  end?: React.ReactNode;
  /** Extra `<li>` after the entries. */
  listEnd?: React.ReactNode;
  /** Extra `<li>` before the entries. */
  listStart?: React.ReactNode;
  start?: React.ReactNode;
}

function SiteMenu({
  className,
  end,
  listEnd,
  listStart,
  start,
}: SiteMenuProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState("");
  return (
    <NavigationMenuRoot
      className={cn("site-menu", className)}
      onValueChange={setOpen}
      value={open}
    >
      {start}
      <NavigationMenuList className="menu-list overlay-surface portfolio-float-surface rounded-lg border border-border bg-popover text-popover-foreground">
        {listStart}
        {SITE_SECTIONS.map((section) => {
          const { featured, href, icon: Icon, id, more, title } = section;
          const current = isCurrentSection(section, pathname);
          return (
            <NavigationMenuItem key={id} value={id}>
              {featured && more ? (
                <>
                  <NavigationMenuTrigger
                    className="trigger !cursor-default"
                    data-current={current}
                    onClick={(event) => {
                      // Hovering opens the panel, so a click that toggled it
                      // would close what the visitor is reaching for.
                      if (isMouseClick(event)) {
                        event.preventDefault();
                        setOpen(id);
                      }
                    }}
                  >
                    <Icon aria-hidden="true" size={16} />
                    {title}
                    <span aria-hidden="true" className="nav-caret" />
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="content">
                    <MenuPanel featured={featured} label={title} more={more} />
                  </NavigationMenuContent>
                </>
              ) : (
                <NavigationMenuLink active={current} asChild>
                  <Link
                    className="trigger"
                    data-current={current}
                    href={href ?? "/"}
                  >
                    <Icon aria-hidden="true" size={16} /> {title}
                  </Link>
                </NavigationMenuLink>
              )}
            </NavigationMenuItem>
          );
        })}
        {listEnd}
      </NavigationMenuList>
      <div className="viewport-position">
        <NavigationMenuViewport className="viewport overlay-surface portfolio-float-surface rounded-lg bg-popover text-popover-foreground" />
      </div>
      {end}
    </NavigationMenuRoot>
  );
}

/**
 * The site menu floating over the page, on the landing and in the docs. Once
 * the page scrolls, the logo and the actions fold into the menu.
 */
export function FloatingSiteMenu({
  className,
  end,
  foldedEnd,
  scrolled,
}: {
  className?: string;
  /** Actions at the far end while the page is at the top. */
  end: React.ReactNode;
  /** The same actions, sized to sit inside the menu. */
  foldedEnd: React.ReactNode;
  scrolled: boolean;
}) {
  return (
    <SiteMenu
      className={cn("navbar-menu", scrolled && "is-scrolled", className)}
      end={
        <div className="nav-side nav-side-end" inert={scrolled || undefined}>
          {end}
        </div>
      }
      listEnd={
        <li className="nav-slot" inert={scrolled ? undefined : true}>
          {foldedEnd}
        </li>
      }
      listStart={
        <li className="nav-slot" inert={scrolled ? undefined : true}>
          <a aria-label="SmoothUI" href="/">
            <Logo mark />
          </a>
        </li>
      }
      start={
        <div className="nav-side nav-side-start" inert={scrolled || undefined}>
          <a href="/">
            <Logo />
          </a>
        </div>
      }
    />
  );
}

function FeaturedItem({ link }: { link: FeaturedLink }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <NavigationMenuLink asChild>
      <Link
        className="enhanced-list-item-link"
        href={link.href}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        onPointerEnter={(e) => setHovered(e.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
        {...externalProps(link)}
      >
        <LibraryPreview
          active={hovered || focused}
          scene={link.scene}
          size="pointer-events-none size-10 self-center"
        />
        <div className="enhanced-list-item-content">
          <div className="enhanced-list-item-heading">{link.title}</div>
          <p className="enhanced-list-item-text">{link.text}</p>
        </div>
      </Link>
    </NavigationMenuLink>
  );
}

function MenuPanel({
  featured,
  label,
  more,
}: {
  featured: readonly FeaturedLink[];
  label: string;
  more: readonly SiteLink[];
}) {
  return (
    <div className="enhanced-submenu">
      <div className="submenu-nav">
        <span className="submenu-label">{label}</span>
        <div className="submenu-items">
          {featured.map((link) => (
            <FeaturedItem key={link.href} link={link} />
          ))}
        </div>
      </div>
      <div className="submenu-aside">
        <span className="submenu-label">More</span>
        <div className="submenu-plain">
          {more.map((link) => (
            <NavigationMenuLink asChild key={link.href}>
              <Link
                className="submenu-plain-link"
                href={link.href}
                {...externalProps(link)}
              >
                <link.icon aria-hidden="true" size={16} />
                {link.title}
              </Link>
            </NavigationMenuLink>
          ))}
        </div>
      </div>
    </div>
  );
}
