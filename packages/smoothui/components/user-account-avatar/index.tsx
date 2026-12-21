"use client";

import {
  Content as PopoverContent,
  Portal as PopoverPortal,
  Root as PopoverRoot,
  Trigger as PopoverTrigger,
} from "@radix-ui/react-popover";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { Eye, Package, User } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useState } from "react";
import { EASE_OUT } from "../../lib/animation";

export interface UserData {
  avatar: string;
  email: string;
  name: string;
}

export interface Order {
  date: string;
  id: string;
  progress: number;
  status: "processing" | "shipped" | "delivered";
}

export interface UserAccountAvatarProps {
  className?: string;
  /** Keep the popover in local document flow for embedded previews. */
  inline?: boolean;
  onOrderView?: (orderId: string) => void;
  onProfileSave?: (user: UserData) => void;
  orders?: Order[];
  user: UserData;
}

const mockOrders: Order[] = [
  { date: "2023-03-15", id: "ORD001", progress: 100, status: "delivered" },
  { date: "2023-03-20", id: "ORD002", progress: 66, status: "shipped" },
];

export default function UserAccountAvatar({
  user,
  orders = mockOrders,
  onProfileSave,
  onOrderView,
  className = "",
  inline = false,
}: UserAccountAvatarProps) {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [userData, setUserData] = useState<UserData>(user);
  const shouldReduceMotion = useReducedMotion();

  const handleSectionClick = (section: string) => {
    setActiveSection(activeSection === section ? null : section);
  };

  const handleProfileSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updatedUser = {
      ...userData,
      email: formData.get("email") as string,
      name: formData.get("name") as string,
    };
    setUserData(updatedUser);
    if (onProfileSave) {
      onProfileSave(updatedUser);
    }
    setActiveSection(null);
  };

  const renderEditProfile = () => (
    <form className="flex flex-col gap-3 p-4" onSubmit={handleProfileSave}>
      <div className="flex flex-col gap-1.5">
        <label
          className="font-medium text-muted-foreground text-xs"
          htmlFor="name"
        >
          Name
        </label>
        <input
          className="focus-ring rounded-md border border-input bg-muted px-3 py-2 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
          defaultValue={userData.name}
          id="name"
          name="name"
          placeholder="Enter your name"
          type="text"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          className="font-medium text-muted-foreground text-xs"
          htmlFor="email"
        >
          Email
        </label>
        <input
          className="focus-ring rounded-md border border-input bg-muted px-3 py-2 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
          defaultValue={userData.email}
          id="email"
          name="email"
          placeholder="Enter your email"
          type="email"
        />
      </div>

      <SmoothButton
        className="mt-2"
        color="accent"
        type="submit"
        variant="solid"
      >
        Save Changes
      </SmoothButton>
    </form>
  );

  const getStatusColor = (status: Order["status"]) => {
    if (status === "processing") {
      return "bg-info";
    }
    if (status === "shipped") {
      return "bg-warning";
    }
    return "bg-success";
  };

  const renderLastOrders = () => (
    <div className="flex flex-col gap-3 p-4">
      {orders.map((order) => (
        <div
          className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3 transition-colors hover:bg-muted/50"
          key={order.id}
        >
          <div className="flex items-center justify-between">
            <div className="font-semibold text-sm">{order.id}</div>
            <div className="text-muted-foreground text-xs">{order.date}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground capitalize">
                  {order.status}
                </span>
                <span className="text-muted-foreground">{order.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  animate={
                    shouldReduceMotion ? {} : { width: `${order.progress}%` }
                  }
                  className={cn(
                    "h-full rounded-full",
                    getStatusColor(order.status),
                  )}
                  initial={shouldReduceMotion ? {} : { width: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          damping: 30,
                          duration: 0.4,
                          stiffness: 300,
                          type: "spring" as const,
                        }
                  }
                />
              </div>
            </div>
            <SmoothButton
              aria-label="View Order"
              className="shrink-0 text-muted-foreground"
              onClick={() => {
                onOrderView?.(order.id);
              }}
              size="icon-sm"
              type="button"
              variant="outline"
            >
              <Eye size={16} />
            </SmoothButton>
          </div>
        </div>
      ))}
    </div>
  );

  const Portal = inline ? Fragment : PopoverPortal;
  return (
    <PopoverRoot>
      <PopoverTrigger asChild>
        <SmoothButton
          className={cn("h-auto gap-2 p-0", className)}
          shape="pill"
          type="button"
          variant="outline"
        >
          <img
            alt="User Avatar"
            className="rounded-full"
            draggable={false}
            height={48}
            src={userData.avatar}
            width={48}
          />
        </SmoothButton>
      </PopoverTrigger>
      <Portal>
        <PopoverContent
          className={cn(
            "overlay-surface z-[70] w-64 rounded-xl border border-border bg-popover text-popover-foreground",
            inline
              ? "overflow-hidden"
              : "max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain",
          )}
          collisionPadding={12}
          onOpenAutoFocus={
            inline ? (event) => event.preventDefault() : undefined
          }
          sideOffset={8}
          style={{ pointerEvents: "auto" }}
        >
          <div style={{ pointerEvents: "auto" }}>
            <div
              className="flex flex-col divide-y divide-border"
              style={{ pointerEvents: "auto" }}
            >
              <SmoothButton
                aria-expanded={activeSection === "profile"}
                className={cn(
                  "h-auto w-full justify-start rounded-lg px-3 py-2.5 font-medium",
                  activeSection === "profile"
                    ? "bg-accent text-accent-foreground hover:bg-accent"
                    : "text-foreground",
                )}
                onClick={() => {
                  handleSectionClick("profile");
                }}
                type="button"
                variant="ghost"
              >
                <User className="shrink-0" size={16} />
                Edit Profile
              </SmoothButton>
              <AnimatePresence initial={false}>
                {activeSection === "profile" && (
                  <motion.div
                    animate={
                      shouldReduceMotion
                        ? { gridTemplateRows: "1fr", opacity: 1 }
                        : {
                            filter: "blur(0px)",
                            gridTemplateRows: "1fr",
                            opacity: 1,
                          }
                    }
                    className="grid overflow-hidden"
                    exit={
                      shouldReduceMotion
                        ? {
                            gridTemplateRows: "0fr",
                            opacity: 0,
                            transition: { duration: 0 },
                          }
                        : {
                            filter: "blur(10px)",
                            gridTemplateRows: "0fr",
                            opacity: 0,
                          }
                    }
                    initial={
                      shouldReduceMotion
                        ? { gridTemplateRows: "0fr", opacity: 0 }
                        : {
                            filter: "blur(10px)",
                            gridTemplateRows: "0fr",
                            opacity: 0,
                          }
                    }
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: EASE_OUT }
                    }
                  >
                    <div className="min-h-0 overflow-hidden">
                      {renderEditProfile()}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <SmoothButton
                aria-expanded={activeSection === "orders"}
                className={cn(
                  "h-auto w-full justify-start rounded-lg px-3 py-2.5 font-medium",
                  activeSection === "orders"
                    ? "bg-accent text-accent-foreground hover:bg-accent"
                    : "text-foreground",
                )}
                onClick={() => {
                  handleSectionClick("orders");
                }}
                type="button"
                variant="ghost"
              >
                <Package className="shrink-0" size={16} />
                Last Orders
              </SmoothButton>
              <AnimatePresence initial={false}>
                {activeSection === "orders" && (
                  <motion.div
                    animate={
                      shouldReduceMotion
                        ? { gridTemplateRows: "1fr", opacity: 1 }
                        : {
                            filter: "blur(0px)",
                            gridTemplateRows: "1fr",
                            opacity: 1,
                          }
                    }
                    className="grid overflow-hidden"
                    exit={
                      shouldReduceMotion
                        ? {
                            gridTemplateRows: "0fr",
                            opacity: 0,
                            transition: { duration: 0 },
                          }
                        : {
                            filter: "blur(10px)",
                            gridTemplateRows: "0fr",
                            opacity: 0,
                          }
                    }
                    initial={
                      shouldReduceMotion
                        ? { gridTemplateRows: "0fr", opacity: 0 }
                        : {
                            filter: "blur(10px)",
                            gridTemplateRows: "0fr",
                            opacity: 0,
                          }
                    }
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: EASE_OUT }
                    }
                  >
                    <div className="min-h-0 overflow-hidden">
                      {renderLastOrders()}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </PopoverContent>
      </Portal>
    </PopoverRoot>
  );
}
