"use client";

import Toaster from "@repo/smoothui/components/toast";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type Dispatch, type SetStateAction, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import { CredentialsScreen, ForgotPasswordScreen } from "./auth-screens";
import { CustomersScreen } from "./customers-screen";
import {
  type AppScreen,
  CUSTOMERS,
  type Customer,
  type DashboardScreen,
  isAuthScreen,
} from "./dashboard-data";
import { DashboardShell } from "./dashboard-shell";
import { OverviewScreen } from "./overview-screen";
import { ProfileScreen } from "./profile-screen";
import { SettingsScreen } from "./settings-screen";

const SCREEN_FADE = { duration: 0.2, ease: EASE_OUT };

export interface DashboardTemplateProps {
  className?: string;
  /** Which screen opens first. Defaults to the overview. */
  defaultScreen?: DashboardScreen;
  /** Called on every navigation, so you can mirror it into your router. */
  onScreenChange?: (screen: DashboardScreen) => void;
  /** Controlled screen. Pair with `onScreenChange`. */
  screen?: DashboardScreen;
}

/**
 * A complete SaaS admin: overview, customers table, profile and settings behind
 * a collapsible sidebar, plus sign in, sign up and password reset in front of it.
 *
 * There is no backend. Every number comes from `dashboard-data.ts` and every
 * submit resolves on a timer, so each screen and each of its states can be seen
 * without an API. Navigation is one piece of state rather than a router, so the
 * template drops into any framework; map `screen` onto your routes when you wire
 * it up.
 */
const DashboardTemplate = ({
  className,
  defaultScreen = "overview",
  onScreenChange,
  screen: screenProp,
}: DashboardTemplateProps) => {
  const [internalScreen, setInternalScreen] =
    useState<DashboardScreen>(defaultScreen);
  const screen = screenProp ?? internalScreen;
  // Held here, above the screens, so a customer added or canceled is still
  // there after visiting another screen.
  const [customers, setCustomers] = useState<Customer[]>(CUSTOMERS);
  const shouldReduceMotion = useReducedMotion();

  // Always update internal state, then tell the listener: a consumer that only
  // listens still gets a working template.
  const navigate = (next: DashboardScreen) => {
    setInternalScreen(next);
    onScreenChange?.(next);
  };

  const transition = shouldReduceMotion ? DURATION_INSTANT : SCREEN_FADE;

  return (
    <Toaster>
      <div
        className={cn(
          "relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground",
          className,
        )}
      >
        <AnimatePresence initial={false} mode="wait">
          {isAuthScreen(screen) ? (
            <motion.div
              animate={{ opacity: 1 }}
              className="flex min-h-0 w-full"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              // Sign in and sign up share a key: AuthForm animates between them.
              key={screen === "forgot-password" ? "forgot" : "credentials"}
              transition={transition}
            >
              {screen === "forgot-password" ? (
                <ForgotPasswordScreen onNavigate={navigate} />
              ) : (
                <CredentialsScreen
                  mode={screen}
                  onAuthenticated={() => navigate("overview")}
                  onNavigate={navigate}
                />
              )}
            </motion.div>
          ) : (
            <motion.div
              animate={{ opacity: 1 }}
              className="flex min-h-0 w-full"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="app"
              transition={transition}
            >
              <DashboardShell
                customerCount={customers.length}
                onNavigate={navigate}
                onSignOut={() => navigate("sign-in")}
                screen={screen}
              >
                <AppScreenView
                  customers={customers}
                  navigate={navigate}
                  onCustomersChange={setCustomers}
                  screen={screen}
                />
              </DashboardShell>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Toaster>
  );
};

const AppScreenView = ({
  customers,
  navigate,
  onCustomersChange,
  screen,
}: {
  customers: Customer[];
  navigate: (screen: DashboardScreen) => void;
  onCustomersChange: Dispatch<SetStateAction<Customer[]>>;
  screen: AppScreen;
}) => {
  switch (screen) {
    case "customers":
      return (
        <CustomersScreen
          customers={customers}
          onCustomersChange={onCustomersChange}
        />
      );
    case "profile":
      return <ProfileScreen onNavigate={navigate} />;
    case "settings":
      return (
        <SettingsScreen
          onNavigate={navigate}
          onSignOut={() => navigate("sign-in")}
        />
      );
    default:
      return <OverviewScreen onNavigate={navigate} />;
  }
};

export default DashboardTemplate;
export type {
  AppScreen,
  AuthScreen,
  Customer,
  DashboardScreen,
} from "./dashboard-data";
