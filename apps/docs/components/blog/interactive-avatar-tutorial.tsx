"use client";
import { Icon as BrandMark } from "@docs/components/icon";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  IconBoxFill24,
  IconEyeFill24,
  IconUserFill24,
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
    description: "Start with a simple avatar button as the trigger element.",
    id: "avatar",
    title: "Avatar Trigger",
  },
  {
    description: "Wrap the avatar with Radix UI's Popover for accessibility.",
    id: "popover",
    title: "Popover Container",
  },
  {
    description: "Add interactive section buttons with state management.",
    id: "buttons",
    title: "Section Buttons",
  },
  {
    description: "Add spring animations for smooth expansion effects.",
    id: "animation",
    title: "Spring Animation",
  },
  {
    description: "Add blur transition for a materializing effect.",
    id: "blur",
    title: "Blur Effect",
  },
  {
    description: "Animate progress bars with spring physics.",
    id: "progress",
    title: "Progress Bars",
  },
  {
    description: "The final component with all features combined.",
    id: "complete",
    title: "Complete",
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];

interface InteractiveAvatarTutorialProps {
  className?: string;
}

// A fictional generated identity, separate from the real article author.
const [tutorialPerson] = somePeople(1, 7);
const mockUser = {
  avatar: getAvatarUrl(tutorialPerson.avatar),
  email: tutorialPerson.email,
  name: tutorialPerson.name,
};

const mockOrders = [
  {
    date: "2025-01-15",
    id: "ORD001",
    progress: 100,
    status: "delivered" as const,
  },
  {
    date: "2025-01-20",
    id: "ORD002",
    progress: 66,
    status: "shipped" as const,
  },
];

// Code snippets for each step
const CODE_SNIPPETS: Record<StepId, string> = {
  animation: `<motion.div
  initial={{ opacity: 0, height: 0 }}
  animate={{ opacity: 1, height: "auto" }}
  exit={{ opacity: 0, height: 0 }}
  transition={{
    type: "spring",
    duration: 0.25,
    bounce: 0  // No overshoot for professional feel
  }}
>`,
  avatar: `<button className="cursor-pointer rounded-full border">
  <img
    src={user.avatar}
    alt="Avatar"
    className="rounded-full"
    width={48}
    height={48}
  />
</button>`,
  blur: `initial={{
  opacity: 0,
  height: 0,
  filter: "blur(10px)"
}}
animate={{
  opacity: 1,
  height: "auto",
  filter: "blur(0px)"
}}`,
  buttons: `const [activeSection, setActiveSection] =
  useState<string | null>(null);

const handleClick = (section: string) => {
  setActiveSection(
    activeSection === section ? null : section
  );
};`,
  complete: `// The complete component includes:
✓ Accessible Radix UI popover
✓ Spring animations with no bounce
✓ Blur transition effect
✓ Animated progress bars
✓ Reduced motion support
✓ Keyboard accessibility`,
  popover: `import { Popover, PopoverTrigger, PopoverContent }
  from "@/components/ui/popover";

<Popover>
  <PopoverTrigger asChild>
    {/* Avatar button */}
  </PopoverTrigger>
  <PopoverContent sideOffset={8}>
    {/* Popover content */}
  </PopoverContent>
</Popover>`,
  progress: `<motion.div
  initial={{ width: 0 }}
  animate={{ width: \`\${progress}%\` }}
  transition={{
    type: "spring",
    stiffness: 300,
    damping: 30,
    duration: 0.4
  }}
/>`,
};

export function InteractiveAvatarTutorial({
  className,
}: InteractiveAvatarTutorialProps) {
  const [currentStep, setCurrentStep] = useState<StepId>("avatar");
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const stepRefs = useRef<Map<string, HTMLElement>>(new Map());
  const indicatorRef = useRef<HTMLDivElement>(null);

  // Get step index for comparison
  const stepIndex = STEPS.findIndex((s) => s.id === currentStep);

  // Determine what to show based on current step
  const showPopover = stepIndex >= 1;
  const showButtons = stepIndex >= 2;
  const showAnimation = stepIndex >= 3;
  const showBlur = stepIndex >= 4;
  const showProgress = stepIndex >= 5;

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

  const handleSectionClick = (section: string) => {
    setActiveSection(activeSection === section ? null : section);
  };

  const getStatusColor = (status: "processing" | "shipped" | "delivered") => {
    if (status === "processing") {
      return "bg-blue-500";
    }
    if (status === "shipped") {
      return "bg-amber-500";
    }
    return "bg-emerald-500";
  };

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
                {step.id === "animation" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    <strong className="text-foreground">Why spring?</strong>{" "}
                    Springs feel more natural than linear timing.{" "}
                    <strong className="text-foreground">Why bounce: 0?</strong>{" "}
                    No overshoot keeps it professional.
                  </p>
                )}
                {step.id === "blur" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    The blur mimics how our eyes focus when something appears.
                  </p>
                )}
                {step.id === "progress" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    Higher stiffness = snappier. Longer duration lets users see
                    the progress.
                  </p>
                )}
                {step.id === "complete" && (
                  <p className="mt-3 text-muted-foreground text-sm">
                    <strong className="text-foreground">Try it!</strong> Click
                    the avatar and explore the sections.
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
            <div className="flex min-h-[450px] items-start justify-center bg-background p-8 pt-16">
              <Popover open={showPopover ? undefined : false}>
                <PopoverTrigger asChild>
                  <button
                    className="size-12 cursor-pointer overflow-hidden rounded-full border bg-background shadow-lg transition-transform hover:scale-105"
                    type="button"
                  >
                    <img
                      alt="User Avatar"
                      className="size-full object-cover"
                      draggable={false}
                      height={48}
                      src={mockUser.avatar}
                      width={48}
                    />
                  </button>
                </PopoverTrigger>
                {showPopover && (
                  <PopoverContent
                    className="z-50 w-64 overflow-hidden rounded-xl border bg-background p-0 shadow-xl"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    sideOffset={8}
                  >
                    <motion.div
                      animate={
                        showAnimation && !shouldReduceMotion
                          ? { height: "auto" }
                          : {}
                      }
                      initial={
                        showAnimation && !shouldReduceMotion
                          ? { height: "auto" }
                          : {}
                      }
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { bounce: 0, duration: 0.25, type: "spring" }
                      }
                    >
                      <div className="flex flex-col divide-y divide-border">
                        {showButtons && (
                          <>
                            <button
                              className={cn(
                                "flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 font-medium text-sm transition-colors",
                                activeSection === "profile"
                                  ? "bg-primary text-primary-foreground"
                                  : "text-foreground hover:bg-muted",
                              )}
                              onClick={() => handleSectionClick("profile")}
                              type="button"
                            >
                              <IconUserFill24 className="shrink-0" size={16} />
                              Edit Profile
                            </button>
                            <AnimatePresence initial={false}>
                              {activeSection === "profile" && showAnimation && (
                                <motion.div
                                  animate={
                                    shouldReduceMotion
                                      ? { height: "auto", opacity: 1 }
                                      : {
                                          filter: showBlur
                                            ? "blur(0px)"
                                            : undefined,
                                          height: "auto",
                                          opacity: 1,
                                        }
                                  }
                                  exit={
                                    shouldReduceMotion
                                      ? {
                                          height: 0,
                                          opacity: 0,
                                          transition: { duration: 0 },
                                        }
                                      : {
                                          filter: showBlur
                                            ? "blur(10px)"
                                            : undefined,
                                          height: 0,
                                          opacity: 0,
                                        }
                                  }
                                  initial={
                                    shouldReduceMotion
                                      ? { height: 0, opacity: 0 }
                                      : {
                                          filter: showBlur
                                            ? "blur(10px)"
                                            : undefined,
                                          height: 0,
                                          opacity: 0,
                                        }
                                  }
                                  transition={
                                    shouldReduceMotion
                                      ? { duration: 0 }
                                      : {
                                          bounce: 0,
                                          duration: 0.25,
                                          type: "spring",
                                        }
                                  }
                                >
                                  <div className="flex flex-col gap-3 p-4">
                                    <div className="flex flex-col gap-1.5">
                                      <label
                                        className="font-medium text-muted-foreground text-xs"
                                        htmlFor="tutorial-avatar-name"
                                      >
                                        Name
                                      </label>
                                      <input
                                        className="rounded-md border border-border bg-background px-3 py-2 text-base text-foreground md:text-sm"
                                        defaultValue={mockUser.name}
                                        id="tutorial-avatar-name"
                                        type="text"
                                      />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                      <label
                                        className="font-medium text-muted-foreground text-xs"
                                        htmlFor="tutorial-avatar-email"
                                      >
                                        Email
                                      </label>
                                      <input
                                        className="rounded-md border border-border bg-background px-3 py-2 text-base text-foreground md:text-sm"
                                        defaultValue={mockUser.email}
                                        id="tutorial-avatar-email"
                                        type="email"
                                      />
                                    </div>
                                    <button
                                      className="mt-2 cursor-pointer rounded-md bg-brand px-4 py-2.5 font-semibold text-sm text-white"
                                      type="button"
                                    >
                                      Save Changes
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                            <button
                              className={cn(
                                "flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 font-medium text-sm transition-colors",
                                activeSection === "orders"
                                  ? "bg-primary text-primary-foreground"
                                  : "text-foreground hover:bg-muted",
                              )}
                              onClick={() => handleSectionClick("orders")}
                              type="button"
                            >
                              <IconBoxFill24 className="shrink-0" size={16} />
                              Last Orders
                            </button>
                            <AnimatePresence initial={false}>
                              {activeSection === "orders" && showAnimation && (
                                <motion.div
                                  animate={
                                    shouldReduceMotion
                                      ? { height: "auto", opacity: 1 }
                                      : {
                                          filter: showBlur
                                            ? "blur(0px)"
                                            : undefined,
                                          height: "auto",
                                          opacity: 1,
                                        }
                                  }
                                  exit={
                                    shouldReduceMotion
                                      ? {
                                          height: 0,
                                          opacity: 0,
                                          transition: { duration: 0 },
                                        }
                                      : {
                                          filter: showBlur
                                            ? "blur(10px)"
                                            : undefined,
                                          height: 0,
                                          opacity: 0,
                                        }
                                  }
                                  initial={
                                    shouldReduceMotion
                                      ? { height: 0, opacity: 0 }
                                      : {
                                          filter: showBlur
                                            ? "blur(10px)"
                                            : undefined,
                                          height: 0,
                                          opacity: 0,
                                        }
                                  }
                                  transition={
                                    shouldReduceMotion
                                      ? { duration: 0 }
                                      : {
                                          bounce: 0,
                                          duration: 0.25,
                                          type: "spring",
                                        }
                                  }
                                >
                                  <div className="flex flex-col gap-3 p-4">
                                    {mockOrders.map((order) => (
                                      <div
                                        className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3"
                                        key={order.id}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="font-semibold text-sm">
                                            {order.id}
                                          </div>
                                          <div className="text-muted-foreground text-xs">
                                            {order.date}
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <div className="flex-1 space-y-2">
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="font-medium capitalize">
                                                {order.status}
                                              </span>
                                              <span className="text-muted-foreground">
                                                {order.progress}%
                                              </span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                              {showProgress ? (
                                                <motion.div
                                                  animate={
                                                    shouldReduceMotion
                                                      ? {}
                                                      : {
                                                          width: `${order.progress}%`,
                                                        }
                                                  }
                                                  className={`h-full rounded-full ${getStatusColor(order.status)}`}
                                                  initial={
                                                    shouldReduceMotion
                                                      ? {}
                                                      : { width: 0 }
                                                  }
                                                  transition={
                                                    shouldReduceMotion
                                                      ? { duration: 0 }
                                                      : {
                                                          damping: 30,
                                                          duration: 0.4,
                                                          stiffness: 300,
                                                          type: "spring",
                                                        }
                                                  }
                                                />
                                              ) : (
                                                <div
                                                  className={`h-full rounded-full ${getStatusColor(order.status)}`}
                                                  style={{
                                                    width: `${order.progress}%`,
                                                  }}
                                                />
                                              )}
                                            </div>
                                          </div>
                                          <button
                                            className="flex shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background p-2"
                                            type="button"
                                          >
                                            <IconEyeFill24
                                              className="text-muted-foreground"
                                              size={16}
                                            />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </>
                        )}
                        {!showButtons && (
                          <div className="p-4 text-center text-muted-foreground text-sm">
                            Popover content will appear here
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </PopoverContent>
                )}
              </Popover>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
