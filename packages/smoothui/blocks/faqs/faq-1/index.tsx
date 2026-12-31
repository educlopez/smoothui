"use client";

import { cn } from "@repo/smoothui-utils";
import {
  Activity,
  Clock,
  DollarSign,
  Download,
  Globe,
  HelpCircle,
  Lock,
  MessageCircle,
  Scale,
  Settings,
  ShoppingBag,
  Undo2,
  Users,
  WalletCards,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { EASE_IN_OUT } from "../../../lib/animation";

const ANIMATION_DURATION = 0.3;
const SPRING_STIFFNESS = 500;
const SPRING_DAMPING = 30;
const HOVER_SCALE = 1.02;
const TAP_SCALE = 0.98;
const INITIAL_Y_OFFSET = 20;
const EXIT_Y_OFFSET = -20;
const FAQ_STAGGER_DELAY = 0.1;

const iconMap = {
  Activity,
  Clock,
  DollarSign,
  Download,
  Globe,
  HelpCircle,
  Lock,
  MessageCircle,
  Scale,
  Settings,
  ShoppingBag,
  Undo2,
  Users,
  WalletCards,
  Zap,
};

interface FaqsGridProps {
  categories?: Array<{
    name: string;
    id: string;
    faqs: Array<{
      question: string;
      answer: string;
      icon: string;
    }>;
  }>;
  description?: string;
  title?: string;
}

export function FaqsGrid({
  title = "FAQs",
  description = "Discover quick and comprehensive answers to common questions about our platform, services, and features.",
  categories = [
    {
      faqs: [
        {
          answer:
            "Install any component with the shadcn CLI: `npx shadcn@latest add @smoothui/<component>`. The code is copied into your project, and it's completely free and open source.",
          icon: "Download",
          question: "How do I install SmoothUI?",
        },
        {
          answer:
            "SmoothUI works with React 16.8+ and supports all modern browsers. No additional dependencies are required beyond React and Tailwind CSS.",
          icon: "Settings",
          question: "What are the system requirements?",
        },
        {
          answer:
            "Yes! SmoothUI is completely free and open source. You can start using it immediately without any trial limitations or hidden costs.",
          icon: "Zap",
          question: "Is SmoothUI free to use?",
        },
      ],
      id: "general",
      name: "General",
    },
    {
      faqs: [
        {
          answer:
            "SmoothUI includes 200+ pre-built components including buttons, forms, navigation, modals, animations, and more. New components are added regularly.",
          icon: "HelpCircle",
          question: "How many components are included?",
        },
        {
          answer:
            "Absolutely! All components are fully customizable using CSS variables, Tailwind classes, or custom CSS. You have complete control over the appearance.",
          icon: "Settings",
          question: "Can I customize the styling?",
        },
        {
          answer:
            "Yes, all components follow WCAG guidelines and include proper ARIA attributes for screen readers and keyboard navigation. Accessibility is a top priority.",
          icon: "Users",
          question: "Are the components accessible?",
        },
      ],
      id: "components",
      name: "Components",
    },
    {
      faqs: [
        {
          answer:
            "You can reach out to our community on Discord, GitHub discussions, or email our support team directly. We're here to help you succeed.",
          icon: "MessageCircle",
          question: "How can I get help?",
        },
        {
          answer:
            "Yes, we offer custom component development and consulting services for enterprise clients. Contact us to discuss your specific needs.",
          icon: "Users",
          question: "Do you offer custom development?",
        },
        {
          answer:
            "We typically respond to support requests within 24 hours during business days. For urgent issues, please mark them as high priority.",
          icon: "Clock",
          question: "What's your response time?",
        },
      ],
      id: "support",
      name: "Support",
    },
  ],
}: FaqsGridProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section className="bg-muted py-16 md:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="max-w-lg">
          <h2 className="font-semibold text-4xl text-foreground">{title}</h2>
          <p className="mt-4 text-balance text-lg text-muted-foreground">
            {description}
          </p>
        </div>

        {/* Tabs Navigation */}
        <div className="mt-8 md:mt-12">
          <div className="flex flex-wrap gap-2 border-border border-b">
            {categories.map((category, index) => (
              <motion.button
                aria-pressed={activeTab === index}
                className={cn(
                  "focus-ring state-transition relative min-h-10 cursor-pointer rounded-t-lg px-4 py-2 font-medium text-sm outline-none",
                  activeTab === index
                    ? "bg-background text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border/50 hover:text-foreground",
                )}
                key={category.id}
                onClick={() => setActiveTab(index)}
                type="button"
                whileHover={shouldReduceMotion ? {} : { scale: HOVER_SCALE }}
                whileTap={shouldReduceMotion ? {} : { scale: TAP_SCALE }}
              >
                {category.name}
                {activeTab === index && (
                  <motion.div
                    className="absolute right-0 bottom-0 left-0 h-0.5 rounded-t-full bg-brand"
                    initial={false}
                    layoutId={shouldReduceMotion ? undefined : "activeTab"}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            damping: SPRING_DAMPING,
                            stiffness: SPRING_STIFFNESS,
                            type: "spring" as const,
                          }
                    }
                  />
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="mt-8 md:mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              animate={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, y: EXIT_Y_OFFSET }
              }
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: INITIAL_Y_OFFSET }
              }
              key={activeTab}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: ANIMATION_DURATION, ease: EASE_IN_OUT }
              }
            >
              <div className="space-y-6">
                <dl className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
                  {categories[activeTab].faqs.map((faq, faqIndex) => {
                    const IconComponent =
                      iconMap[faq.icon as keyof typeof iconMap] || HelpCircle;

                    return (
                      <motion.div
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, y: 0 }
                        }
                        className="space-y-3"
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: INITIAL_Y_OFFSET }
                        }
                        key={`${categories[activeTab].id}-${faq.question}`}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : {
                                delay: faqIndex * FAQ_STAGGER_DELAY,
                                duration: 0.4,
                              }
                        }
                      >
                        <dt className="space-y-3 font-semibold text-foreground">
                          <div className="flex size-8 items-center justify-center rounded-md border bg-card *:m-auto *:size-4">
                            <IconComponent className="h-4 w-4" />
                          </div>
                          {faq.question}
                        </dt>
                        <dd className="text-base text-muted-foreground">
                          {faq.answer}
                        </dd>
                      </motion.div>
                    );
                  })}
                </dl>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export default FaqsGrid;
