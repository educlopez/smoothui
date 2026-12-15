"use client";

import AnimatedStepper from "@repo/smoothui/components/animated-stepper";
import { MapPin, Package, Truck, Warehouse } from "lucide-react";

const steps = [
  {
    detail: "The store has received your order.",
    icon: <Package size={14} />,
    label: "Ordered",
    title: "Order confirmed",
  },
  {
    detail: "Your parcel is ready for collection.",
    icon: <Warehouse size={14} />,
    label: "Packed",
    title: "Packed for dispatch",
  },
  {
    detail: "The carrier has collected your parcel.",
    icon: <Truck size={14} />,
    label: "In transit",
    title: "On the way",
  },
  {
    detail: "Your parcel has arrived.",
    icon: <MapPin size={14} />,
    label: "Delivered",
    title: "Package delivered",
  },
].map(({ icon, label, title, detail }) => ({
  content: (
    <div className="grid grid-cols-[auto_1fr] items-center gap-3 rounded-xl border border-border bg-card p-4">
      <span
        aria-hidden="true"
        className="grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-muted-foreground text-xs">{detail}</p>
      </div>
    </div>
  ),
  icon,
  label,
}));

export default function AnimatedStepperDemo() {
  return (
    <AnimatedStepper
      allowClickNavigation
      className="w-full max-w-sm"
      defaultStep={1}
      steps={steps}
    />
  );
}
