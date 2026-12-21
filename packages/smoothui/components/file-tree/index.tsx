"use client";

import { cn } from "@repo/smoothui-utils";
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export interface FileTreeItem {
  badge?: ReactNode;
  children?: FileTreeItem[];
  icon?: ReactNode;
  id: string;
  name: string;
  type: "file" | "folder";
}

export interface FileTreeProps {
  /** Additional CSS classes */
  className?: string;
  /** Ids expanded by default (uncontrolled) */
  defaultExpanded?: string[];
  /** Controlled list of expanded folder ids */
  expanded?: string[];
  /** Indentation per level, in pixels */
  indent?: number;
  /** Recursive tree data */
  items: FileTreeItem[];
  /** Called when the expanded set changes */
  onExpandedChange?: (expanded: string[]) => void;
  /** Called when the selected item changes */
  onSelectedChange?: (id: string) => void;
  /** Controlled selected item id */
  selected?: string;
  /** Draw vertical guide lines connecting nested levels */
  showLines?: boolean;
}

const DEFAULT_INDENT = 16;
const ROTATE_OPEN = 90;
const ROTATE_CLOSED = 0;
const TYPEAHEAD_PATTERN = /^[a-z0-9]$/i;

interface FlatNode {
  item: FileTreeItem;
  level: number;
  parentId: string | null;
}

const flattenVisible = (
  nodes: FileTreeItem[],
  expandedSet: Set<string>,
  level: number,
  parentId: string | null,
): FlatNode[] => {
  const result: FlatNode[] = [];
  for (const node of nodes) {
    result.push({ item: node, level, parentId });
    if (
      node.type === "folder" &&
      node.children &&
      node.children.length > 0 &&
      expandedSet.has(node.id)
    ) {
      result.push(
        ...flattenVisible(node.children, expandedSet, level + 1, node.id),
      );
    }
  }
  return result;
};

interface FileTreeRowProps {
  expandedSet: Set<string>;
  focusedId: string | undefined;
  indent: number;
  level: number;
  node: FileTreeItem;
  onFocusItem: (id: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>, id: string) => void;
  onSelect: (id: string) => void;
  onToggle: (id: string, force?: boolean) => void;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
  selectedId: string | undefined;
  shouldReduceMotion: boolean;
  showLines: boolean;
}

const FileTreeRow = ({
  node,
  level,
  indent,
  showLines,
  expandedSet,
  selectedId,
  focusedId,
  shouldReduceMotion,
  onToggle,
  onSelect,
  onFocusItem,
  onKeyDown,
  registerRef,
}: FileTreeRowProps) => {
  const isFolder = node.type === "folder";
  const hasChildren = isFolder && Boolean(node.children?.length);
  const isOpen = hasChildren && expandedSet.has(node.id);
  const isSelected = selectedId === node.id;
  const isFocused = focusedId === node.id;
  const folderIcon = isOpen ? (
    <FolderOpen className="text-brand" size={16} />
  ) : (
    <Folder className="text-brand" size={16} />
  );
  const defaultIcon = isFolder ? (
    folderIcon
  ) : (
    <File
      className={isSelected ? "text-foreground" : "text-muted-foreground"}
      size={16}
    />
  );

  return (
    <div
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-label={node.name}
      aria-level={level}
      aria-selected={isSelected}
      className="outline-none forced-colors:focus-visible:outline-2 [&:focus-visible>[data-file-tree-row]]:ring-2 [&:focus-visible>[data-file-tree-row]]:ring-ring [&:focus-visible>[data-file-tree-row]]:ring-inset"
      onClick={(event) => {
        if (
          event.target !== event.currentTarget &&
          (!(event.target instanceof Element) ||
            event.target.closest("[data-file-tree-row]")?.parentElement !==
              event.currentTarget)
        ) {
          return;
        }
        event.currentTarget.focus();
        onSelect(node.id);
        if (hasChildren) {
          onToggle(node.id);
        }
      }}
      onFocus={(event) => {
        if (event.currentTarget === event.target) {
          onFocusItem(node.id);
        }
      }}
      onKeyDown={(event) => {
        if (event.currentTarget === event.target) {
          event.stopPropagation();
          onKeyDown(event, node.id);
        }
      }}
      ref={(el) => registerRef(node.id, el)}
      role="treeitem"
      tabIndex={isFocused ? 0 : -1}
    >
      <div
        className={cn(
          "state-transition flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1",
          isSelected
            ? "bg-primary font-medium text-primary-foreground"
            : "hover:bg-muted",
        )}
        data-file-tree-row=""
        style={{ paddingInlineStart: level * indent }}
      >
        <span
          aria-hidden="true"
          className="flex size-4 shrink-0 items-center justify-center rtl:-scale-x-100"
        >
          {hasChildren ? (
            <motion.span
              animate={{ rotate: isOpen ? ROTATE_OPEN : ROTATE_CLOSED }}
              className="flex"
              initial={false}
              transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_SNAPPY}
            >
              <ChevronRight size={14} />
            </motion.span>
          ) : null}
        </span>
        <span aria-hidden="true" className="flex shrink-0 items-center">
          {node.icon ?? defaultIcon}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">{node.name}</span>
        {node.badge ? (
          <span className="ms-auto shrink-0 rounded-full bg-card px-2 py-0.5 text-muted-foreground text-xs">
            {node.badge}
          </span>
        ) : null}
      </div>
      {hasChildren ? (
        <div
          aria-hidden={isOpen ? undefined : "true"}
          className={cn(
            "grid transition-[grid-template-rows] duration-250 ease-out motion-reduce:transition-none",
            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
          inert={!isOpen}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: Tree descendants require a group, not a form fieldset. */}
          <div
            className={cn(
              "relative min-h-0 overflow-hidden",
              showLines &&
                "before:absolute before:inset-y-0 before:w-px before:bg-border before:[inset-inline-start:var(--tree-guide)]",
            )}
            role="group"
            style={
              { "--tree-guide": `${level * indent + 7}px` } as CSSProperties
            }
          >
            {node.children?.map((child) => (
              <FileTreeRow
                expandedSet={expandedSet}
                focusedId={focusedId}
                indent={indent}
                key={child.id}
                level={level + 1}
                node={child}
                onFocusItem={onFocusItem}
                onKeyDown={onKeyDown}
                onSelect={onSelect}
                onToggle={onToggle}
                registerRef={registerRef}
                selectedId={selectedId}
                shouldReduceMotion={shouldReduceMotion}
                showLines={showLines}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

const FileTree = ({
  items,
  defaultExpanded,
  expanded: expandedProp,
  onExpandedChange,
  selected: selectedProp,
  onSelectedChange,
  indent = DEFAULT_INDENT,
  showLines = false,
  className,
}: FileTreeProps) => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const isExpandedControlled = expandedProp !== undefined;
  const [internalExpanded, setInternalExpanded] = useState<string[]>(
    defaultExpanded ?? [],
  );
  const expandedList = isExpandedControlled ? expandedProp : internalExpanded;
  const expandedSet = useMemo(() => new Set(expandedList), [expandedList]);

  const isSelectedControlled = selectedProp !== undefined;
  const [internalSelected, setInternalSelected] = useState<string | undefined>(
    undefined,
  );
  const selectedId = isSelectedControlled ? selectedProp : internalSelected;

  const flatList = useMemo(
    () => flattenVisible(items, expandedSet, 1, null),
    [items, expandedSet],
  );
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const visible = useMemo(
    () => new Set(flatList.map(({ item }) => item.id)),
    [flatList],
  );
  const parents = useMemo(() => {
    const index = new Map<string, string>();
    const visit = (nodes: FileTreeItem[], parent?: string) => {
      for (const node of nodes) {
        if (parent) {
          index.set(node.id, parent);
        }
        if (node.children) {
          visit(node.children, node.id);
        }
      }
    };
    visit(items);
    return index;
  }, [items]);
  let activeFocusId = focusedId ?? selectedId;
  while (activeFocusId && !visible.has(activeFocusId)) {
    activeFocusId = parents.get(activeFocusId);
  }
  activeFocusId ??= flatList[0]?.item.id;
  const treeRef = useRef<HTMLDivElement>(null);

  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const registerRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      itemRefs.current.set(id, el);
    } else {
      itemRefs.current.delete(id);
    }
  }, []);
  const focusItem = useCallback((id: string | undefined) => {
    if (id) {
      itemRefs.current.get(id)?.focus();
    }
  }, []);

  useLayoutEffect(() => {
    if (
      focusedId &&
      activeFocusId !== focusedId &&
      treeRef.current?.contains(document.activeElement)
    ) {
      setFocusedId(activeFocusId);
      focusItem(activeFocusId);
    }
  }, [activeFocusId, focusedId, focusItem]);

  const setExpandedList = useCallback(
    (next: string[]) => {
      setInternalExpanded(next);
      onExpandedChange?.(next);
    },
    [onExpandedChange],
  );

  const toggleExpanded = useCallback(
    (id: string, force?: boolean) => {
      const isOpen = expandedSet.has(id);
      const shouldOpen = force ?? !isOpen;
      if (shouldOpen === isOpen) {
        return;
      }
      setExpandedList(
        shouldOpen
          ? [...expandedList, id]
          : expandedList.filter((existing) => existing !== id),
      );
    },
    [expandedSet, expandedList, setExpandedList],
  );

  const handleSelect = useCallback(
    (id: string) => {
      setInternalSelected(id);
      onSelectedChange?.(id);
      setFocusedId(id);
    },
    [onSelectedChange],
  );

  const flatIndexById = useMemo(() => {
    const map = new Map<string, number>();
    for (const [index, entry] of flatList.entries()) {
      map.set(entry.item.id, index);
    }
    return map;
  }, [flatList]);

  const moveFocusTo = useCallback(
    (id: string | undefined) => {
      if (!id) {
        return;
      }
      setFocusedId(id);
      focusItem(id);
    },
    [focusItem],
  );

  const typeahead = useCallback(
    (letter: string, fromIndex: number) => {
      const lower = letter.toLowerCase();
      const count = flatList.length;
      for (let offset = 1; offset <= count; offset++) {
        const index = (fromIndex + offset) % count;
        if (flatList[index].item.name.toLowerCase().startsWith(lower)) {
          moveFocusTo(flatList[index].item.id);
          return;
        }
      }
    },
    [flatList, moveFocusTo],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>, id: string) => {
      const index = flatIndexById.get(id);
      if (index === undefined) {
        return;
      }
      const entry = flatList[index];
      const node = entry.item;

      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      const openKey = rtl ? "ArrowLeft" : "ArrowRight";
      const closeKey = rtl ? "ArrowRight" : "ArrowLeft";
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          moveFocusTo(flatList[index + 1]?.item.id);
          break;
        case "ArrowUp":
          event.preventDefault();
          moveFocusTo(flatList[index - 1]?.item.id);
          break;
        case openKey:
          event.preventDefault();
          if (node.type === "folder" && node.children?.length) {
            if (expandedSet.has(node.id)) {
              const next = flatList[index + 1];
              if (next && next.parentId === node.id) {
                moveFocusTo(next.item.id);
              }
            } else {
              toggleExpanded(node.id, true);
            }
          }
          break;
        case closeKey:
          event.preventDefault();
          if (node.type === "folder" && expandedSet.has(node.id)) {
            toggleExpanded(node.id, false);
          } else if (entry.parentId) {
            moveFocusTo(entry.parentId);
          }
          break;
        case "Home":
          event.preventDefault();
          moveFocusTo(flatList[0]?.item.id);
          break;
        case "End":
          event.preventDefault();
          moveFocusTo(flatList.at(-1)?.item.id);
          break;
        case "Enter":
        case " ":
          event.preventDefault();
          handleSelect(node.id);
          break;
        default:
          if (
            !(event.metaKey || event.ctrlKey || event.altKey) &&
            TYPEAHEAD_PATTERN.test(event.key)
          ) {
            event.preventDefault();
            typeahead(event.key, index);
          }
          break;
      }
    },
    [
      flatIndexById,
      flatList,
      expandedSet,
      toggleExpanded,
      moveFocusTo,
      handleSelect,
      typeahead,
    ],
  );

  return (
    <div
      aria-label="Files"
      className={cn("select-none text-sm", className)}
      ref={treeRef}
      role="tree"
    >
      {items.map((node) => (
        <FileTreeRow
          expandedSet={expandedSet}
          focusedId={activeFocusId}
          indent={indent}
          key={node.id}
          level={1}
          node={node}
          onFocusItem={setFocusedId}
          onKeyDown={handleKeyDown}
          onSelect={handleSelect}
          onToggle={toggleExpanded}
          registerRef={registerRef}
          selectedId={selectedId}
          shouldReduceMotion={shouldReduceMotion}
          showLines={showLines}
        />
      ))}
    </div>
  );
};

export default FileTree;
