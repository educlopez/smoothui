"use client";

import { faqs } from "@docs/components/landing/faqs-data";
import { SectionHeader } from "@docs/components/landing/section-header";
import { FloatingCoffee } from "@docs/components/mascot/floating-coffees";
import Accordion, {
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@repo/smoothui/components/accordion";
import { IconChevronDownFill24 } from "nucleo-core-fill-24";

export function FAQ() {
  return (
    <section className="relative w-full bg-background px-8 py-24">
      <div className="grid gap-8 border-border border-y py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div>
          <SectionHeader align="left" title="Frequently asked questions" />
          <FloatingCoffee
            outfit="espresso"
            className="pointer-events-none mt-9 hidden size-28 -rotate-12 lg:block"
          />
        </div>
        <div className="w-full max-w-3xl">
          <Accordion className="divide-border rounded-xl border-border">
            {faqs.map((faq, index) => (
              <AccordionItem
                className="data-open:bg-card"
                key={faq.question}
                value={`item-${index}`}
              >
                <AccordionHeader>
                  <AccordionTrigger
                    className="min-h-12 cursor-pointer px-4 py-4 text-[0.9375rem] sm:px-6"
                    hideChevron
                  >
                    <span className="flex items-center justify-between gap-3">
                      {faq.question}
                      <IconChevronDownFill24
                        aria-hidden
                        className="size-3.5 shrink-0 text-muted-foreground group-data-panel-open:rotate-180 motion-safe:transition-transform"
                      />
                    </span>
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel className="sm:[&>div]:px-6">
                  {faq.answer}
                </AccordionPanel>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
