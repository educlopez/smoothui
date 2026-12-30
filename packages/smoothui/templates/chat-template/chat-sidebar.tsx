"use client";

import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import SiriOrb from "@repo/smoothui/components/siri-orb";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";
import {
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatConversation } from "./chat-data";

/** Fictional generated demo identity, shared with the other examples. */
const [USER] = somePeople(1, 0);
const USER_AVATAR = getAvatarUrl(USER.avatar);

export interface ChatSidebarProps {
  activeId: string;
  className?: string;
  /** Icon rail instead of the full pane. Keeps navigation reachable. */
  collapsed?: boolean;
  conversations: ChatConversation[];
  onNewChat: () => void;
  onOpenSettings?: () => void;
  onSelect: (id: string) => void;
  onSignOut?: () => void;
  onToggleCollapsed?: () => void;
}

export const ChatSidebar = ({
  activeId,
  className,
  collapsed = false,
  conversations,
  onNewChat,
  onOpenSettings,
  onSelect,
  onSignOut,
  onToggleCollapsed,
}: ChatSidebarProps) => {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // The search filters for real. A search box that does nothing is the kind of
  // fake content this template exists to avoid.
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? conversations.filter((conversation) =>
          conversation.title.toLowerCase().includes(needle),
        )
      : conversations;

    const byGroup = new Map<string, ChatConversation[]>();
    for (const conversation of matching) {
      const bucket = byGroup.get(conversation.group) ?? [];
      bucket.push(conversation);
      byGroup.set(conversation.group, bucket);
    }
    return [...byGroup.entries()];
  }, [conversations, query]);

  if (collapsed) {
    return (
      <aside
        className={cn(
          "flex h-full w-[4.5rem] shrink-0 flex-col items-center gap-2 border-border/60 border-r bg-muted/60 py-3",
          className,
        )}
      >
        <SiriOrb size="22px" state="idle" />
        <RailButton
          icon={<PanelLeftOpen aria-hidden="true" size={16} />}
          label="Expand sidebar"
          onClick={onToggleCollapsed}
        />
        <RailButton
          icon={<Plus aria-hidden="true" size={16} />}
          label="New chat"
          onClick={onNewChat}
        />
        <RailButton
          icon={<Search aria-hidden="true" size={16} />}
          label="Search chats"
          onClick={() => {
            onToggleCollapsed?.();
            // Expanding and focusing in one action, so the icon is a shortcut
            // rather than a two-step detour.
            requestAnimationFrame(() => searchRef.current?.focus());
          }}
        />
        <div className="mt-auto">
          <AccountMenu
            align="rail"
            onOpenSettings={onOpenSettings}
            onSignOut={onSignOut}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "flex h-full w-[17rem] shrink-0 flex-col gap-3 border-border/60 border-r bg-muted/60 p-3",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="flex items-center gap-2 font-medium text-sm">
          <SiriOrb size="22px" state="idle" />
          Scoop Assistant
        </span>
        <SmoothButton
          aria-label="Collapse sidebar"
          className="text-muted-foreground"
          onClick={onToggleCollapsed}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <PanelLeftClose aria-hidden="true" size={16} />
        </SmoothButton>
      </div>

      <SmoothButton
        className="w-full justify-start rounded-xl border border-border/60 bg-background px-3 py-2 text-left text-sm"
        onClick={onNewChat}
        type="button"
        variant="outline"
      >
        <Plus aria-hidden="true" size={15} />
        New chat
      </SmoothButton>

      {/* Icon and field share one flex row rather than absolute-positioning the
          icon over padding: the gap is then a single value instead of two that
          have to be kept in sync, and `type="search"` cannot push the text away
          with its own intrinsic padding. */}
      <label className="flex items-center gap-2 rounded-xl border border-transparent bg-muted px-2.5 py-2 transition-colors focus-within:border-border focus-within:bg-background">
        <span className="sr-only">Search chats</span>
        <Search
          aria-hidden="true"
          className="shrink-0 text-muted-foreground"
          size={14}
        />
        <input
          className="w-full appearance-none bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search chats"
          ref={searchRef}
          type="search"
          value={query}
        />
      </label>

      <nav className="-mx-1 flex-1 overflow-y-auto px-1">
        {groups.length === 0 && (
          <p className="px-2 py-6 text-center text-muted-foreground text-xs">
            No chats match “{query}”.
          </p>
        )}

        {groups.map(([group, items]) => (
          <div className="mb-3" key={group}>
            <p className="px-2 pt-1 pb-1.5 font-medium text-muted-foreground text-xs">
              {group}
            </p>
            <ul className="flex flex-col gap-0.5">
              {items.map((conversation) => (
                <li key={conversation.id}>
                  <SmoothButton
                    aria-current={
                      conversation.id === activeId ? "page" : undefined
                    }
                    className={cn(
                      "h-auto w-full justify-start truncate rounded-lg px-2 py-2 text-left font-normal text-sm",
                      conversation.id === activeId
                        ? "bg-foreground/10 text-foreground"
                        : "text-muted-foreground",
                    )}
                    onClick={() => onSelect(conversation.id)}
                    type="button"
                    variant="ghost"
                  >
                    {conversation.title}
                  </SmoothButton>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-border/60 border-t pt-3">
        <AccountMenu
          align="pane"
          onOpenSettings={onOpenSettings}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
};

const RailButton = ({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) => (
  <SmoothButton
    aria-label={label}
    className="text-muted-foreground"
    onClick={onClick}
    size="icon-sm"
    title={label}
    type="button"
    variant="ghost"
  >
    {icon}
  </SmoothButton>
);

interface AccountMenuProps {
  align: "pane" | "rail";
  onOpenSettings?: () => void;
  onSignOut?: () => void;
}

/**
 * The account menu, with the theme switch inside it.
 *
 * It flips the `dark` class on the document root rather than shipping a theme
 * provider: that is the one contract every Tailwind setup already has, so the
 * control works the moment the template is installed instead of after wiring.
 * Settings and Sign out appear once you pass their handlers, so the menu never
 * shows an item that does nothing.
 */
const AccountMenu = ({
  align,
  onOpenSettings,
  onSignOut,
}: AccountMenuProps) => {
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

  const items: DropdownMenuItemConfig[] = [
    {
      icon: isDark ? (
        <Sun aria-hidden="true" size={14} />
      ) : (
        <Moon aria-hidden="true" size={14} />
      ),
      key: "theme",
      label: isDark ? "Light mode" : "Dark mode",
      onSelect: () => document.documentElement.classList.toggle("dark"),
    },
  ];
  if (onOpenSettings) {
    items.push({
      icon: <Settings aria-hidden="true" size={14} />,
      key: "settings",
      label: "Settings",
      onSelect: onOpenSettings,
    });
  }
  if (onSignOut) {
    items.push({
      icon: <LogOut aria-hidden="true" size={14} />,
      key: "sign-out",
      label: "Sign out",
      onSelect: onSignOut,
    });
  }

  return (
    <DropdownMenu align="start" className="w-52" items={items}>
      <SmoothButton
        aria-label={`Account menu for ${USER.name}`}
        className={cn(
          "h-auto w-full gap-2 rounded-xl text-left font-normal",
          align === "pane" ? "justify-start p-1.5" : "justify-center p-1",
        )}
        type="button"
        variant="ghost"
      >
        <img
          alt=""
          className="size-7 shrink-0 rounded-full object-cover"
          height={28}
          src={USER_AVATAR}
          width={28}
        />
        {align === "pane" && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">{USER.name}</span>
            <span className="block text-muted-foreground text-xs">
              Pro plan
            </span>
          </span>
        )}
      </SmoothButton>
    </DropdownMenu>
  );
};

export default ChatSidebar;
