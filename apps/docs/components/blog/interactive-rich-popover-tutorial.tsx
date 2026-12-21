"use client";
import { Icon as BrandMark } from "@docs/components/icon";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { motion, useReducedMotion } from "motion/react";
import {
  IconClockFill24,
  IconExternalLinkFill24,
  IconMediaPlayFill24,
} from "nucleo-core-fill-24";
import { useEffect, useRef, useState } from "react";

// SmoothUI Logo Isotype
const SmoothUIIsotype = () => (
  <div className="flex size-7 items-center justify-center rounded-full bg-brand/20">
    <BrandMark className="size-4 text-brand" />
  </div>
);

// Step definitions for the tutorial
const STEPS = [
  {
    description:
      "Start with an inline trigger that opens the popover on click.",
    id: "trigger",
    title: "Trigger Element",
  },
  {
    description:
      "Structure the popover with icon, title, description, and metadata.",
    id: "content",
    title: "Rich Content",
  },
  {
    description: "Add scale and opacity animation for smooth appearance.",
    id: "animation",
    title: "Entry Animation",
  },
  {
    description: "Add blur transition for a materializing glass effect.",
    id: "blur",
    title: "Blur Effect",
  },
  {
    description: "Use spring animation for natural, responsive movement.",
    id: "spring",
    title: "Spring Physics",
  },
  {
    description: "The final component with all features combined.",
    id: "complete",
    title: "Complete",
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];

interface InteractiveRichPopoverTutorialProps {
  className?: string;
}

// Code snippets for each step
const CODE_SNIPPETS: Record<StepId, string> = {
  animation: `<motion.div
  initial={{ opacity: 0, scale: 0.95, y: 5 }}
  animate={{ opacity: 1, scale: 1, y: 0 }}
  exit={{ opacity: 0, scale: 0.95, y: 5 }}
>
  {/* Popover content */}
</motion.div>`,
  blur: `initial={{
  opacity: 0,
  scale: 0.95,
  y: 5,
  filter: "blur(8px)"
}}
animate={{
  opacity: 1,
  scale: 1,
  y: 0,
  filter: "blur(0px)"
}}`,
  complete: `// The complete component includes:
✓ Scale + opacity animation
✓ Blur materializing effect
✓ Spring physics (stiffness: 500)
✓ Rich content structure
✓ Reduced motion support
✓ Dark theme aesthetic`,
  content: `<PopoverContent className="w-80 rounded-2xl bg-black p-4">
  <div className="flex gap-3">
    <div className="size-10 rounded-lg bg-red-600">
      <YouTubeIcon />
    </div>
    <div className="flex-1">
      <h3 className="font-semibold text-white">
        Video Title
        <IconExternalLinkFill24 className="ml-1 inline" />
      </h3>
      <p className="text-white/70 text-sm">
        Description text here...
      </p>
    </div>
  </div>
</PopoverContent>`,
  spring: `transition={{
  type: "spring",
  stiffness: 500,  // Quick response
  damping: 30,     // Smooth settling
  duration: 0.2    // Fast but visible
}}`,
  trigger: `<Popover>
  <PopoverTrigger asChild>
    <button className="cursor-pointer text-brand underline">
      hover or click me
    </button>
  </PopoverTrigger>
  <PopoverContent>
    {/* Popover content */}
  </PopoverContent>
</Popover>`,
};

// Helper function to get transition config
const getTransition = (
  shouldReduceMotion: boolean | null,
  showSpring: boolean,
) => {
  if (shouldReduceMotion) {
    return { duration: 0 };
  }
  if (showSpring) {
    return {
      damping: 30,
      duration: 0.2,
      stiffness: 500,
      type: "spring" as const,
    };
  }
  return { duration: 0.2 };
};

// YouTube icon component
const YouTubeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24" {...props}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export function InteractiveRichPopoverTutorial({
  className,
}: InteractiveRichPopoverTutorialProps) {
  const [currentStep, setCurrentStep] = useState<StepId>("trigger");
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const stepRefs = useRef<Map<string, HTMLElement>>(new Map());
  const indicatorRef = useRef<HTMLDivElement>(null);

  // Get step index for comparison
  const stepIndex = STEPS.findIndex((s) => s.id === currentStep);

  // Determine what to show based on current step
  const showContent = stepIndex >= 1;
  const showAnimation = stepIndex >= 2;
  const showBlur = stepIndex >= 3;
  const showSpring = stepIndex >= 4;

  // Track scroll position to update current step
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const stepId = entry.target.getAttribute("data-step");
            if (stepId) {
              setCurrentStep(stepId as StepId);
            }
          }
        }
      },
      { rootMargin: "-20% 0px -20% 0px", threshold: 0.5 },
    );

    for (const ref of stepRefs.current.values()) {
      observer.observe(ref);
    }

    return () => observer.disconnect();
  }, []);

  // Update indicator position
  useEffect(() => {
    const activeRef = stepRefs.current.get(currentStep);
    const stepsContainer =
      indicatorRef.current?.parentElement?.querySelector(".space-y-6");
    if (activeRef && indicatorRef.current && stepsContainer) {
      const containerRect = stepsContainer.getBoundingClientRect();
      const activeRect = activeRef.getBoundingClientRect();
      const top = activeRect.top - containerRect.top + 16;
      indicatorRef.current.style.transform = `translateY(${top}px)`;
    }
  }, [currentStep]);

  const handleStepClick = (stepId: StepId) => {
    const ref = stepRefs.current.get(stepId);
    if (ref) {
      ref.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className={cn("relative", className)}>
      <div className="grid min-w-0 gap-8 lg:grid-cols-[1fr_400px]">
        {/* Left: Slides/Content */}
        <div className="relative min-w-0">
          {/* Indicator logo */}
          <div
            className="absolute -left-1 z-10 hidden transition-transform duration-300 ease-out lg:block"
            ref={indicatorRef}
            style={{ transform: "translateY(16px)" }}
          >
            <SmoothUIIsotype />
          </div>

          {/* Steps */}
          <div className="space-y-6 lg:pl-8">
            {STEPS.map((step) => (
              <section
                className={cn(
                  "state-transition relative cursor-pointer scroll-mt-32 rounded-xl p-4",
                  "hover:bg-muted/50",
                  currentStep === step.id && "bg-muted/30",
                )}
                data-active={currentStep === step.id}
                data-step={step.id}
                key={step.id}
                onClick={() => handleStepClick(step.id)}
                ref={(el) => {
                  if (el) {
                    stepRefs.current.set(step.id, el);
                  }
                }}
              >
                <h3 className="mb-1 font-semibold text-foreground uppercase tracking-wide">
                  {step.title}
                </h3>
                <p className="mb-4 text-muted-foreground text-sm">
                  {step.description}
                </p>

                {/* Code snippet with Shiki highlighting */}
                <div className="[&_figure]:!my-0 [&_pre]:!text-xs max-w-full overflow-x-auto rounded-lg text-sm [&_figure]:rounded-lg">
                  <DynamicCodeBlock
                    code={CODE_SNIPPETS[step.id]}
                    lang="tsx"
                    options={{
                      themes: {
                        dark: "catppuccin-mocha",
                        light: "catppuccin-latte",
                      },
                    }}
                  />
                </div>

                {/* Additional notes for specific steps */}
                {step.id === "blur" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    The blur creates a "materializing" effect, as if the content
                    is coming into focus from behind frosted glass.
                  </p>
                )}
                {step.id === "spring" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    <strong className="text-foreground">Stiffness 500</strong>{" "}
                    makes it feel responsive.{" "}
                    <strong className="text-foreground">Duration 0.2s</strong>{" "}
                    keeps it snappy without being jarring.
                  </p>
                )}
                {step.id === "complete" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    <strong className="text-foreground">Try it!</strong> Click
                    the trigger to see the animation in action.
                  </p>
                )}
              </section>
            ))}
          </div>
        </div>

        {/* Right: Demo Preview */}
        <div className="not-prose lg:sticky lg:top-32 lg:h-fit">
          <div className="overflow-hidden rounded-2xl border bg-muted/20">
            {/* Demo header */}
            <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
              <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
                Live Preview
              </span>
              <span className="rounded-full bg-brand/10 px-2 py-0.5 font-medium text-brand text-xs">
                Step {stepIndex + 1}/{STEPS.length}
              </span>
            </div>

            {/* Demo content */}
            <div className="flex min-h-[350px] items-center justify-center bg-background p-8">
              <p className="text-center text-foreground text-sm leading-relaxed">
                Check out the latest{" "}
                <Popover onOpenChange={setIsOpen} open={isOpen}>
                  <PopoverTrigger asChild>
                    <button
                      className="cursor-pointer font-medium text-brand underline underline-offset-2 hover:text-brand/80"
                      type="button"
                    >
                      announcement video
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="z-50 w-80 overflow-hidden border-0 bg-transparent p-0 shadow-none"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    sideOffset={8}
                  >
                    <motion.div
                      animate={
                        showAnimation && !shouldReduceMotion
                          ? {
                              filter: showBlur ? "blur(0px)" : undefined,
                              opacity: 1,
                              scale: 1,
                              y: 0,
                            }
                          : { opacity: 1 }
                      }
                      className="rounded-2xl border border-white/10 bg-black p-4 shadow-xl"
                      initial={
                        showAnimation && !shouldReduceMotion
                          ? {
                              filter: showBlur ? "blur(8px)" : undefined,
                              opacity: 0,
                              scale: 0.95,
                              y: 5,
                            }
                          : { opacity: 1 }
                      }
                      transition={getTransition(shouldReduceMotion, showSpring)}
                    >
                      {showContent ? (
                        <div className="flex gap-3">
                          {/* Icon */}
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-600">
                            <YouTubeIcon className="size-5 text-white" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 space-y-2">
                            <div>
                              <a
                                className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
                                href="https://youtube.com"
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                Introducing GPT-5
                                <IconExternalLinkFill24 className="size-3.5" />
                              </a>
                              <p className="mt-1 max-w-[220px] text-pretty text-sm text-white/70">
                                OpenAI announces their most capable model yet
                                with groundbreaking capabilities.
                              </p>
                            </div>

                            {/* Meta & Action */}
                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center gap-1.5 text-white/50 text-xs">
                                <IconClockFill24 className="size-3.5" />
                                <span>12:34</span>
                              </div>
                              <button
                                className="flex cursor-pointer items-center gap-1.5 rounded-md bg-white px-3 py-1.5 font-medium text-black text-xs transition-colors hover:bg-white/90"
                                type="button"
                              >
                                <IconMediaPlayFill24 className="size-3.5" />
                                Play
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-4 text-center text-sm text-white/50">
                          Popover content here
                        </div>
                      )}
                    </motion.div>
                  </PopoverContent>
                </Popover>{" "}
                from OpenAI.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
