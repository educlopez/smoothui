import { sceneFor } from "@docs/components/gallery/preview-scenes";
import charts from "@docs/content/docs/charts/meta.json";
import catalogue from "@docs/content/docs/components/meta.json";
import primitives from "@docs/content/docs/primitives/meta.json";
import { getBlockCategories } from "@docs/lib/blocks-gallery";
import { getTheme } from "@docs/lib/registry-themes";
import { getTemplates } from "@docs/lib/templates-gallery";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PrimitiveScene } from "./primitive-scenes";
import { CaptureReady } from "./ready";
import { CaptureStage } from "./stage";
import { SurfaceScene } from "./surface-scenes";
import { ThemeSample } from "./theme-sample";

const EXAMPLE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTEXTUAL_PRIMITIVES = new Set([
  "alert",
  "badge",
  "empty",
  "kbd",
  "meter",
  "separator",
]);
const CONTEXTUAL_SURFACES = new Set([
  "emboss-surface",
  "squircle",
  "tweet-card",
]);

function RecordingStage({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={
        wide
          ? "light min-h-dvh w-full bg-muted text-foreground [--demo-stage-height:100dvh]"
          : "light relative isolate grid min-h-dvh w-full grid-cols-[minmax(0,1fr)] place-items-center overflow-hidden bg-muted px-5 text-foreground [--demo-stage-height:100dvh]"
      }
      data-gallery-capture=""
      id={wide ? undefined : "poster-root"}
    >
      <style>{`
        nextjs-portal, [data-demo-options], [data-demo-options-island] { display: none !important }
      `}</style>
      <CaptureReady />
      {children}
    </div>
  );
}

export default async function Capture({
  searchParams,
}: PageProps<"/lab/gallery-cards/capture">) {
  const { scene, mode, variant } = await searchParams;

  if (
    process.env.NODE_ENV !== "development" ||
    typeof scene !== "string" ||
    !EXAMPLE_SLUG.test(scene)
  ) {
    notFound();
  }
  if (scene.startsWith("block-")) {
    const slug = scene.slice(6);
    if (
      !(await getBlockCategories()).some(({ blocks }) => blocks.includes(slug))
    ) {
      notFound();
    }
    if (variant === "responsive") {
      return (
        <RecordingStage wide>
          <iframe
            className="mx-auto block h-dvh w-full border-0 motion-safe:transition-[width] motion-safe:duration-300"
            data-responsive-block=""
            src={`/blocks/preview/${slug}`}
            title="Responsive block preview"
          />
        </RecordingStage>
      );
    }
    const { default: Block } = await import(`@docs/examples/${slug}.tsx`);
    return (
      <RecordingStage wide>
        <Block />
      </RecordingStage>
    );
  }
  if (scene.startsWith("template-")) {
    const slug = scene.slice(9);
    if (!getTemplates().some(({ installer }) => installer === slug)) {
      notFound();
    }
    const { default: Template } = await import(`@docs/examples/${slug}.tsx`);
    return (
      <RecordingStage wide>
        <Template />
      </RecordingStage>
    );
  }
  if (
    scene === "theme-base" ||
    (scene.startsWith("theme-") && scene !== "theme-toggle")
  ) {
    const vars = getTheme(scene === "theme-base" ? "theme" : scene)?.cssVars;
    if (!(vars?.dark && vars.light)) {
      notFound();
    }
    return (
      <RecordingStage>
        <ThemeSample dark={vars.dark} light={vars.light} />
      </RecordingStage>
    );
  }
  const isStandaloneVariant =
    scene === "toast-fold-stack" ||
    scene === "island-ruler" ||
    scene === "genie-popover" ||
    scene === "split-activity";
  if (
    !(
      isStandaloneVariant ||
      catalogue.pages.includes(scene) ||
      charts.pages.includes(scene) ||
      primitives.pages.includes(scene)
    )
  ) {
    notFound();
  }
  if (CONTEXTUAL_PRIMITIVES.has(scene)) {
    return (
      <RecordingStage>
        <PrimitiveScene slug={scene} />
      </RecordingStage>
    );
  }
  if (CONTEXTUAL_SURFACES.has(scene)) {
    return (
      <RecordingStage>
        <SurfaceScene slug={scene} />
      </RecordingStage>
    );
  }
  if (scene === "breakpoint-indicator" && variant === "responsive") {
    return (
      <RecordingStage wide>
        <iframe
          className="mx-auto block h-dvh w-full border-0 motion-safe:transition-[width] motion-safe:duration-300"
          data-responsive-block=""
          src="/blocks/preview/breakpoint-indicator"
          title="Breakpoint preview"
        />
      </RecordingStage>
    );
  }
  const item = sceneFor(scene);
  if (item && mode !== "example") {
    return <CaptureStage scene={item.slug} />;
  }
  const example = await import(`@docs/examples/${scene}.tsx`);
  const alternate =
    typeof variant === "string" &&
    Object.hasOwn(example.demoScenes ?? {}, variant)
      ? example.demoScenes[variant]
      : undefined;
  const Example = alternate ?? example.default;
  return (
    <RecordingStage wide={Boolean(example.fullCanvas)}>
      <Example />
    </RecordingStage>
  );
}
