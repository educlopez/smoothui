"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { ProductPreview } from "../../shared";

const SPRING = {
  bounce: 0.1,
  duration: 0.25,
  type: "spring" as const,
};

const features = [
  {
    description:
      "Every component is designed with usability in mind. Clean interfaces that your users will love from the first interaction.",
    image: "/examples/people/maya-solis.webp",
    imageAlt: "Generated portrait of Maya Solis",
    title: "Intuitive Design",
  },
  {
    description:
      "Optimized animations that only use transform and opacity. Hardware-accelerated rendering for butter-smooth 60fps experiences.",
    screen: "dashboard" as const,
    title: "Blazing Performance",
  },
  {
    description:
      "Full TypeScript support, comprehensive documentation, and one-command installation via the shadcn registry.",
    screen: "catalogue" as const,
    title: "Developer Experience",
  },
];

export function FeaturesAlternating() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="features-alternating-heading">
      <div className="py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2
              className="text-balance font-bold text-3xl tracking-tight md:text-4xl"
              id="features-alternating-heading"
            >
              Why developers choose us
            </h2>
            <p className="mt-4 text-foreground/70 text-lg">
              Designed for developer productivity and user delight.
            </p>
          </div>
          <div className="space-y-24">
            {features.map((feature, index) => {
              const isReversed = index % 2 === 1;
              const slideDirection = isReversed ? 24 : -24;

              return (
                <div
                  className={cn(
                    "grid items-center gap-12 md:grid-cols-2",
                    isReversed && "md:[direction:rtl]",
                  )}
                  key={feature.title}
                >
                  <motion.div
                    className="md:[direction:ltr]"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: slideDirection }
                    }
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING}
                    viewport={{ margin: "-100px", once: true }}
                    whileInView={
                      shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
                    }
                  >
                    <h3 className="mb-4 font-bold text-2xl">{feature.title}</h3>
                    <p className="text-foreground/70 text-lg leading-relaxed">
                      {feature.description}
                    </p>
                  </motion.div>

                  <motion.div
                    className="md:[direction:ltr]"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: -slideDirection }
                    }
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING}
                    viewport={{ margin: "-100px", once: true }}
                    whileInView={
                      shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
                    }
                  >
                    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-md">
                      {feature.screen ? (
                        <ProductPreview screen={feature.screen} />
                      ) : (
                        <img
                          alt={feature.imageAlt}
                          className="aspect-[1440/920] w-full object-cover object-[center_18%]"
                          draggable={false}
                          src={feature.image}
                        />
                      )}
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default FeaturesAlternating;
