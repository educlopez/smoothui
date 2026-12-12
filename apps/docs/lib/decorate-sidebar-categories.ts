import type { Folder, Node, Root, Separator } from "fumadocs-core/page-tree";
import { resolveIcon } from "./nucleo-icons-plugin";

/**
 * Lucide-style names (resolved via nucleo) for `---Category---` separators.
 * Leaf pages keep no sidebar icons — only these section labels carry a glyph.
 */
const CATEGORY_ICONS: Record<string, string> = {
  // Components
  "3D & Tactile": "Box",
  // Primitives
  Actions: "ToggleLeft",
  "AI & tooling": "Wand2",
  "AI · Agent": "Bot",
  "AI · Chat": "MessageSquare",
  "AI · Orbs": "Orbit",
  Backgrounds: "Image",

  // Blocks / templates / community
  Blocks: "Zap",
  Button: "Square",
  Buttons: "Square",
  Community: "Users",
  Concepts: "Lightbulb",
  Creative: "Paintbrush",
  Cursor: "MousePointer",
  "Data Viz": "ChartPie",
  Display: "LayoutGrid",
  Feedback: "MessageSquare",
  Forms: "ListChecks",
  Frameworks: "AppWindow",

  // Guides
  "Get started": "Rocket",
  // Shared
  Guide: "BookOpen",
  Guides: "BookOpen",
  "HTML Canvas": "Layers",
  "Image & Gallery": "Images",
  Interface: "Shapes",
  Loaders: "LoaderCircle",
  Materials: "Layers",
  "Media & Gallery": "Images",
  More: "RectangleEllipsis",
  Navigation: "Navigation",
  Others: "RectangleEllipsis",
  Overlays: "Layers",
  Patterns: "Shapes",
  Pointer: "MousePointer",
  Reference: "FileText",
  Scroll: "PanelBottom",
  "SmoothUI & shadcn": "Box",
  "Surfaces & Shaders": "Sparkles",
  Templates: "PanelsTopLeft",
  Text: "Type",
  Transitions: "Blend",
};

const separatorLabel = (node: Separator): string =>
  typeof node.name === "string" ? node.name : "";

// Group these existing pages only in the sidebar; their source paths stay flat.
const groupGuideReference = (children: Node[]): Node[] => {
  const start = children.findIndex(
    (child) =>
      child.type === "separator" && separatorLabel(child) === "Reference"
  );
  const separator = children[start];
  if (separator?.type !== "separator") {
    return children;
  }
  const rest = children.slice(start + 1);
  const next = rest.findIndex((child) => child.type === "separator");
  const end = next < 0 ? rest.length : next;
  return [
    ...children.slice(0, start),
    {
      $id: separator.$id,
      children: rest.slice(0, end),
      defaultOpen: false,
      icon: resolveIcon("FileText"),
      name: separator.name,
      type: "folder",
    },
    ...rest.slice(end),
  ];
};

const decorateNode = (node: Node): Node => {
  if (node.type === "separator") {
    const label = separatorLabel(node);
    const iconName = CATEGORY_ICONS[label];
    if (!iconName || node.icon) {
      return node;
    }
    const icon = resolveIcon(iconName);
    return icon ? { ...node, icon } : node;
  }

  if (node.type === "folder") {
    const children =
      node.root && node.name === "Guides"
        ? groupGuideReference(node.children)
        : node.children;
    return {
      ...node,
      children: children.map(decorateNode),
    } as Folder;
  }

  return node;
};

// Keep existing /docs/libraries links but place the examples beside the catalogue.
const nestExamples = (nodes: Node[]): Node[] => {
  const examples = nodes.find(
    (node) => node.type === "folder" && node.$id === "libraries"
  );
  const components = nodes.find(
    (node) => node.type === "folder" && node.$id === "components"
  );
  if (examples?.type !== "folder" || components?.type !== "folder") {
    return nodes;
  }
  const index = components.children.findIndex(
    (node) => node.type === "page" && node.url === "/docs/components"
  );
  if (index < 0) {
    return nodes;
  }
  const children = [...components.children];
  children.splice(index + 1, 0, ...examples.children);
  return nodes
    .filter((node) => node !== examples)
    .map((node) => {
      if (node !== components) {
        return node;
      }
      return { ...components, children };
    });
};

/** Attach category icons to `---Section---` separators in the docs page tree. */
export const decorateSidebarCategories = (tree: Root): Root => ({
  ...tree,
  children: nestExamples(tree.children).map(decorateNode),
});
