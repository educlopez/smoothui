"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@repo/smoothui/components/command";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import Kbd from "@repo/smoothui/components/kbd";
import Sidebar, {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@repo/smoothui/components/sidebar";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { toast } from "@repo/smoothui/components/toast";
import { cn } from "@repo/smoothui-utils";
import {
  ChevronsUpDown,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";
import {
  ANNOUNCEMENT,
  type AppScreen,
  VIEWER,
  WORKSPACE,
} from "./dashboard-data";
import { SmoothUILogo } from "./smoothui-logo";

interface NavItem {
  icon: ReactNode;
  id: AppScreen;
  label: string;
}

const NAV_GROUPS: { items: NavItem[]; label: string }[] = [
  {
    items: [
      {
        icon: <LayoutDashboard aria-hidden="true" />,
        id: "overview",
        label: "Overview",
      },
      {
        icon: <Users aria-hidden="true" />,
        id: "customers",
        label: "Customers",
      },
    ],
    label: "Workspace",
  },
  {
    items: [
      {
        icon: <UserRound aria-hidden="true" />,
        id: "profile",
        label: "Profile",
      },
      {
        icon: <Settings aria-hidden="true" />,
        id: "settings",
        label: "Settings",
      },
    ],
    label: "Account",
  },
];

const NAV = NAV_GROUPS.flatMap((group) => group.items);

export const SCREEN_TITLE: Record<AppScreen, string> = {
  customers: "Customers",
  overview: "Overview",
  profile: "Profile",
  settings: "Settings",
};

/**
 * Flips the `dark` class on the document root rather than shipping a theme
 * provider: every Tailwind setup already honours it, so the control works the
 * moment the template is installed. Swap it for your theme hook if you have one.
 */
const useDocumentTheme = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.classList.contains("dark"));
    read();
    // Something else on the page can flip the class too; keep the label true.
    const observer = new MutationObserver(read);
    observer.observe(root, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    setIsDark(next);
  };

  return { isDark, toggle };
};

export interface DashboardShellProps {
  children: ReactNode;
  /** Shown at the end of the Customers row. */
  customerCount: number;
  onNavigate: (screen: AppScreen) => void;
  onSignOut: () => void;
  screen: AppScreen;
}

export const DashboardShell = ({
  children,
  customerCount,
  onNavigate,
  onSignOut,
  screen,
}: DashboardShellProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [showNews, setShowNews] = useState(true);
  const theme = useDocumentTheme();
  const mainRef = useRef<HTMLElement>(null);

  // ⌘K / Ctrl+K opens the palette from anywhere inside the template. Listened
  // for in the capture phase and stopped there: while the dashboard is mounted
  // it owns the shortcut, so a site-wide search on the same keys stays shut.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        event.stopPropagation();
        setIsPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);

  const go = (next: AppScreen) => {
    onNavigate(next);
    setIsDrawerOpen(false);
    setIsPaletteOpen(false);
    // A new screen starts at its top, not wherever the last one was scrolled.
    mainRef.current?.scrollTo({ top: 0 });
  };

  const accountItems: DropdownMenuItemConfig[] = [
    {
      icon: <UserRound aria-hidden="true" size={14} />,
      key: "profile",
      label: "View profile",
      onSelect: () => go("profile"),
    },
    {
      icon: <Settings aria-hidden="true" size={14} />,
      key: "settings",
      label: "Account settings",
      onSelect: () => go("settings"),
    },
    {
      icon: theme.isDark ? (
        <Sun aria-hidden="true" size={14} />
      ) : (
        <Moon aria-hidden="true" size={14} />
      ),
      key: "theme",
      label: theme.isDark ? "Light mode" : "Dark mode",
      onSelect: theme.toggle,
    },
    { key: "sep", label: "", separator: true },
    {
      icon: <LogOut aria-hidden="true" size={14} />,
      key: "sign-out",
      label: "Sign out",
      onSelect: onSignOut,
      variant: "destructive",
    },
  ];

  const pane = (onClose?: () => void) => (
    <NavPane
      accountItems={accountItems}
      customerCount={customerCount}
      onClose={onClose}
      onDismissNews={() => setShowNews(false)}
      onNavigate={go}
      onOpenSearch={() => setIsPaletteOpen(true)}
      screen={screen}
      showNews={showNews}
    />
  );

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground">
      <SidebarProvider
        collapsed={isCollapsed}
        onCollapsedChange={setIsCollapsed}
      >
        <Sidebar className="hidden w-[17rem] md:flex">{pane()}</Sidebar>
      </SidebarProvider>

      <MobileDrawer onClose={() => setIsDrawerOpen(false)} open={isDrawerOpen}>
        <SidebarProvider collapsed={false}>
          <Sidebar className="h-full shadow-black/10 shadow-xl">
            {pane(() => setIsDrawerOpen(false))}
          </Sidebar>
        </SidebarProvider>
      </MobileDrawer>

      {/* Inert behind the open drawer, so focus stays inside the dialog. */}
      <div className="flex min-w-0 flex-1 flex-col" inert={isDrawerOpen}>
        {/* Phones only: the sidebar is behind this bar's menu button. */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-border border-b px-3 md:hidden">
          <SmoothButton
            aria-label="Open navigation"
            className="text-muted-foreground"
            onClick={() => setIsDrawerOpen(true)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Menu aria-hidden="true" size={18} />
          </SmoothButton>
          <Wordmark />
          <SmoothButton
            aria-label="Search"
            className="ml-auto text-muted-foreground"
            onClick={() => setIsPaletteOpen(true)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Search aria-hidden="true" size={18} />
          </SmoothButton>
        </div>

        <main
          aria-label={SCREEN_TITLE[screen]}
          className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
          ref={mainRef}
        >
          {children}
        </main>
      </div>

      <CommandDialog
        description="Jump to a screen or run an action."
        onOpenChange={setIsPaletteOpen}
        open={isPaletteOpen}
        title={`Search ${WORKSPACE.name}`}
      >
        <CommandInput placeholder="Search screens and actions…" />
        <CommandList>
          <CommandEmpty>Nothing matches that.</CommandEmpty>
          <CommandGroup heading="Go to">
            {NAV.map((item) => (
              <CommandItem
                key={item.id}
                onSelect={() => go(item.id)}
                value={item.label}
              >
                <span className="[&_svg]:size-4">{item.icon}</span>
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Actions">
            <CommandItem
              onSelect={() => {
                theme.toggle();
                setIsPaletteOpen(false);
              }}
              value="Toggle theme"
            >
              {theme.isDark ? (
                <Sun aria-hidden="true" size={16} />
              ) : (
                <Moon aria-hidden="true" size={16} />
              )}
              {theme.isDark ? "Switch to light mode" : "Switch to dark mode"}
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setIsPaletteOpen(false);
                onSignOut();
              }}
              value="Sign out"
            >
              <LogOut aria-hidden="true" size={16} />
              Sign out
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
};

/* -------------------------------------------------------------------------- */

const Wordmark = ({ hideName = false }: { hideName?: boolean }) => (
  <span className="flex min-w-0 items-center text-foreground">
    <SmoothUILogo className="h-6 w-auto" markOnly={hideName} />
    <span className="sr-only">{WORKSPACE.name}</span>
  </span>
);

interface NavPaneProps {
  accountItems: DropdownMenuItemConfig[];
  customerCount: number;
  /** Present in the drawer, where the header button closes it. */
  onClose?: () => void;
  onDismissNews: () => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenSearch: () => void;
  screen: AppScreen;
  showNews: boolean;
}

const NavPane = ({
  accountItems,
  customerCount,
  onClose,
  onDismissNews,
  onNavigate,
  onOpenSearch,
  screen,
  showNews,
}: NavPaneProps) => {
  const { collapsed } = useSidebar();

  return (
    <>
      <SidebarHeader className="h-auto flex-col items-stretch gap-4 px-4 pt-5 pb-2">
        <div
          className={cn(
            "flex items-center justify-between gap-2",
            collapsed && "justify-center",
          )}
        >
          {collapsed ? (
            // At 56px the expand button takes the wordmark's place instead
            // of squeezing in beside it.
            <SidebarTrigger>
              <PanelLeftOpen aria-hidden="true" size={16} />
            </SidebarTrigger>
          ) : (
            <>
              <Wordmark />
              {onClose ? (
                <SmoothButton
                  aria-label="Close navigation"
                  className="text-muted-foreground"
                  onClick={onClose}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <PanelLeftClose aria-hidden="true" size={16} />
                </SmoothButton>
              ) : (
                <SidebarTrigger>
                  <PanelLeftClose aria-hidden="true" size={16} />
                </SidebarTrigger>
              )}
            </>
          )}
        </div>

        {collapsed ? (
          <SmoothButton
            aria-keyshortcuts="Meta+K Control+K"
            aria-label="Search"
            className="self-center text-muted-foreground"
            onClick={onOpenSearch}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Search aria-hidden="true" />
          </SmoothButton>
        ) : (
          <SmoothButton
            aria-keyshortcuts="Meta+K Control+K"
            className="h-10 w-full bg-card px-3 font-normal text-muted-foreground [&>span]:w-full [&>span]:justify-start"
            onClick={onOpenSearch}
            suffix={<Kbd className="ml-auto">⌘K</Kbd>}
            type="button"
            variant="outline"
          >
            <Search aria-hidden="true" size={16} />
            Search
          </SmoothButton>
        )}
      </SidebarHeader>

      <SidebarContent className="gap-5 px-3 pt-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {collapsed ? null : (
              <p className="px-2.5 pb-1.5 font-medium text-muted-foreground text-xs">
                {group.label}
              </p>
            )}
            <SidebarMenu aria-label={group.label}>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    active={item.id === screen}
                    className="h-10 font-medium"
                    icon={item.icon}
                    onClick={() => onNavigate(item.id)}
                  >
                    {item.label}
                  </SidebarMenuButton>
                  {item.id !== "customers" || collapsed ? null : (
                    <Badge
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 bg-card tabular-nums"
                      size="sm"
                      variant="outline"
                    >
                      {customerCount}
                    </Badge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
        ))}
      </SidebarContent>

      <SidebarFooter className="gap-3 border-t-0 px-3 pb-4">
        <SidebarMenu aria-label="Help">
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-10 font-medium"
              icon={<LifeBuoy aria-hidden="true" />}
              onClick={() =>
                toast("Support is online", {
                  description: "Replies usually land within the hour.",
                })
              }
            >
              Support
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {showNews && !collapsed ? (
          <div className="rounded-xl bg-muted/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-sm">Revenue forecasts</p>
              <SmoothButton
                aria-label="Dismiss announcement"
                className="-mt-1 -mr-1 text-muted-foreground"
                onClick={onDismissNews}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" size={14} />
              </SmoothButton>
            </div>
            <img
              alt={ANNOUNCEMENT.alt}
              className="mt-3 aspect-[12/7] w-full rounded-lg object-cover"
              height={140}
              src={ANNOUNCEMENT.photo}
              width={240}
            />
            <p className="mt-3 text-pretty text-muted-foreground text-sm">
              See next quarter's MRR from today's trials and renewals.
            </p>
            <div className="mt-3 flex gap-3 text-sm">
              <SmoothButton
                className="h-auto p-0 text-muted-foreground"
                onClick={onDismissNews}
                type="button"
                variant="link"
              >
                Dismiss
              </SmoothButton>
              <SmoothButton
                className="h-auto p-0 font-medium text-brand-ink"
                color="accent"
                onClick={() =>
                  toast("Forecasts", {
                    description: "Open Overview and pick a 12-month range.",
                  })
                }
                type="button"
                variant="link"
              >
                What's new?
              </SmoothButton>
            </div>
          </div>
        ) : null}

        <DropdownMenu align="start" items={accountItems}>
          <button
            aria-label={`Account menu for ${VIEWER.name}`}
            className={cn(
              "state-transition focus-ring flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left outline-none hover:bg-muted/60",
              collapsed &&
                "justify-center border-transparent bg-transparent p-1",
            )}
            type="button"
          >
            <Avatar
              alt=""
              fallback={VIEWER.name.slice(0, 1)}
              size="lg"
              src={VIEWER.avatar}
              status="online"
            />
            {collapsed ? null : (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-sm">
                    {VIEWER.name}
                  </span>
                  <span className="block truncate text-muted-foreground text-sm">
                    {VIEWER.email}
                  </span>
                </span>
                <ChevronsUpDown
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground"
                  size={16}
                />
              </>
            )}
          </button>
        </DropdownMenu>
      </SidebarFooter>
    </>
  );
};

/* -------------------------------------------------------------------------- */

const MobileDrawer = ({
  children,
  onClose,
  open,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
}) => {
  const shouldReduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      const panel = panelRef.current;
      (
        panel?.querySelector<HTMLElement>("[aria-current='page']") ??
        panel?.querySelector<HTMLElement>("button")
      )?.focus();
      return;
    }
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  }, [open]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            animate={{ opacity: 1 }}
            aria-label="Close navigation"
            className="absolute inset-0 z-20 cursor-default bg-foreground/20 md:hidden"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="dashboard-drawer-scrim"
            onClick={onClose}
            tabIndex={-1}
            transition={
              shouldReduceMotion ? DURATION_INSTANT : { duration: 0.2 }
            }
            type="button"
          />
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            aria-label="Navigation"
            aria-modal="true"
            className="absolute inset-y-0 left-0 z-30 flex md:hidden"
            exit={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 1, x: "-100%" }
            }
            initial={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 1, x: "-100%" }
            }
            key="dashboard-drawer-panel"
            onKeyDown={onKeyDown}
            ref={panelRef}
            role="dialog"
            transition={
              shouldReduceMotion
                ? DURATION_INSTANT
                : { ...SPRING_DEFAULT, bounce: 0 }
            }
          >
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
};

export default DashboardShell;
