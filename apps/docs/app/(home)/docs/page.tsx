import { Installer } from "@docs/components/installer";
import { cn } from "@repo/shadcn-ui/lib/utils";
import type { Metadata } from "next";
import Link, { type LinkProps } from "next/link";
import { IconBooksFill24, IconPencilFill24 } from "nucleo-core-fill-24";

const DOCS_DESCRIPTION =
  "Docs for SmoothUI: animated React components on Motion and Tailwind, installed from the shadcn registry.";

export const metadata: Metadata = {
  alternates: {
    canonical: "/docs",
  },
  description: DOCS_DESCRIPTION,
  // Without these, this page inherited the root layout's title and description
  // verbatim, so / and /docs were duplicates of each other. Open Graph and
  // Twitter are set too: the root layout defines them absolutely, and a child
  // title does not replace that social title on its own.
  openGraph: {
    description: DOCS_DESCRIPTION,
    images: [
      {
        alt: "SmoothUI components",
        height: 630,
        url: "/og/edition/docs",
        width: 1200,
      },
    ],
    title: "Documentation",
    type: "website",
    url: "/docs",
  },
  title: "Documentation",
  twitter: {
    card: "summary_large_image",
    description: DOCS_DESCRIPTION,
    images: ["/og/edition/docs"],
    title: "Documentation",
  },
};

const PORTAL = [
  {
    description: "Setup, themes, and motion.",
    href: "/docs/guides",
    icon: <IconBooksFill24 className="size-full" />,
    name: "Guides",
  },
  {
    description: "Interactive React components.",
    href: "/docs/components",
    icon: <IconPencilFill24 className="size-full" />,
    name: "Components",
  },
  {
    description: "Ready-to-use page sections.",
    href: "/docs/blocks",
    icon: <IconPencilFill24 className="size-full" />,
    name: "Blocks",
  },
] as const;

export default function DocsPage() {
  return (
    <div
      className="docs-type mx-auto w-full max-w-4xl px-4 pt-24 pb-20 sm:px-6 md:pt-32"
      data-docs-portal=""
    >
      <section aria-labelledby="docs-title" className="docs-intro">
        <h1
          className="docs-page-title font-allo-display font-semibold text-foreground"
          id="docs-title"
        >
          SmoothUI documentation
        </h1>
        <p>
          Animated components and blocks for React, Motion, and Tailwind CSS.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 text-start md:grid-cols-3">
          {PORTAL.map((item) => (
            <Item
              className="flex items-start gap-4"
              href={item.href}
              key={item.name}
            >
              <Icon>{item.icon}</Icon>
              <div>
                <h2 className="mb-1 font-semibold text-foreground">
                  {item.name}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {item.description}
                </p>
              </div>
            </Item>
          ))}
        </div>
      </section>

      <div className="mt-8 max-w-prose space-y-6 border-border border-t pt-6 text-foreground/85 leading-relaxed">
        <section aria-labelledby="how-to-install" className="space-y-3">
          <h2
            className="text-balance font-allo-display font-semibold text-2xl text-foreground"
            id="how-to-install"
          >
            How to install
          </h2>
          <p className="text-pretty">
            Start in a React project with Tailwind CSS and shadcn/ui. If you
            still need to set those up, follow the{" "}
            <TextLink href="/docs/guides/getting-started">
              getting started guide
            </TextLink>
            .
          </p>
          <Installer addToKit={false} packageName="smooth-button" />
          <p className="text-pretty">
            Both commands copy the component and its dependencies into your
            project.
          </p>
        </section>
        <section aria-labelledby="where-to-go-next" className="space-y-3">
          <h2
            className="text-balance font-allo-display font-semibold text-2xl text-foreground"
            id="where-to-go-next"
          >
            Where to go next
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <TextLink href="/docs/guides/themes">Themes</TextLink> — colour
              themes you can install into any shadcn project.
            </li>
            <li>
              <TextLink href="/docs/guides/add-animations-to-shadcn">
                Add animations to shadcn
              </TextLink>{" "}
              — CSS, hand-rolled Motion, or a pre-animated component.
            </li>
            <li>
              <TextLink href="/blog/best-react-animation-libraries">
                Compare React animation libraries
              </TextLink>{" "}
              — pick an animation engine when you need to build from scratch.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

function TextLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      className="focus-ring rounded-sm font-medium text-foreground underline underline-offset-4 outline-none"
      href={href}
    >
      {children}
    </Link>
  );
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="docs-inset-control size-8 shrink-0 bg-muted p-1.5 text-foreground"
    >
      {children}
    </div>
  );
}

function Item(
  props: LinkProps & { children: React.ReactNode; className?: string }
) {
  return (
    <Link
      {...props}
      className={cn(
        "docs-panel focus-ring state-transition p-3 outline-none hover:bg-muted",
        props.className
      )}
    >
      {props.children}
    </Link>
  );
}
