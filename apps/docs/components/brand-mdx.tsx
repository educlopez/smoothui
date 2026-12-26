import { canonicalDocHref } from "@docs/lib/docs-href";
import { cn } from "@repo/smoothui-utils";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ComponentType } from "react";
import { brandify } from "./brand-mark";

const DefaultLink = defaultMdxComponents.a as ComponentType<
  ComponentProps<"a">
>;

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

const heading = (tag: HeadingTag, withMarks: boolean) => {
  const Default = defaultMdxComponents[tag] as ComponentType<
    ComponentProps<HeadingTag>
  >;
  return ({ children, className, ...props }: ComponentProps<HeadingTag>) => {
    const title = withMarks ? brandify(children) : children;
    // Fumadocs adds a copy button inside each linked heading. Keep it
    // discoverable without appending its name to every rotor entry.
    const titleId =
      props.id && !props["aria-label"] && !props["aria-labelledby"]
        ? `${props.id}:title`
        : undefined;
    const content = titleId ? <span id={titleId}>{title}</span> : title;
    return (
      <Default
        {...props}
        aria-labelledby={props["aria-labelledby"] ?? titleId}
        className={cn("[&>button:focus-visible]:opacity-100", className)}
      >
        {content}
      </Default>
    );
  };
};

const headings = (withMarks: boolean) => ({
  h1: heading("h1", withMarks),
  h2: heading("h2", withMarks),
  h3: heading("h3", withMarks),
  h4: heading("h4", withMarks),
  h5: heading("h5", withMarks),
  h6: heading("h6", withMarks),
});

export const blogHeadings = headings(false);

/**
 * Running-text elements that give project names their mark. Spread after the
 * default components in every MDX renderer. `strong` and `em` stay intrinsic so
 * brandify can walk through them from the paragraph that holds them.
 */
export const brandMdxComponents = {
  a: (props) => (
    <DefaultLink {...props} href={canonicalDocHref(props.href)}>
      {brandify(props.children)}
    </DefaultLink>
  ),
  ...headings(true),
  li: (props) => <li {...props}>{brandify(props.children)}</li>,
  p: (props) => <p {...props}>{brandify(props.children)}</p>,
  td: (props) => <td {...props}>{brandify(props.children)}</td>,
  th: (props) => <th {...props}>{brandify(props.children)}</th>,
} satisfies MDXComponents;
