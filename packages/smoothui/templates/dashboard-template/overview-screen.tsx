"use client";

import Avatar from "@repo/smoothui/components/avatar";
import PieChart, {
  PieCenter,
  PieSlice,
} from "@repo/smoothui/components/pie-chart";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { toast } from "@repo/smoothui/components/toast";
import {
  ToggleGroupItem,
  ToggleGroupRoot,
} from "@repo/smoothui/components/toggle-group";
import { cn } from "@repo/smoothui-utils";
import {
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  Download,
  TrendingUp,
  UserPlus,
  UsersRound,
  XCircle,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  ACTIVITY,
  type ActivityItem,
  type AppScreen,
  CUSTOMERS,
  formatAgo,
  formatCurrency,
  formatMonth,
  formatNumber,
  formatPercent,
  PLAN_LABEL,
  PLAN_MIX,
  type RangeId,
  REVENUE_SERIES,
  SIDE_STATS,
  VIEWER,
} from "./dashboard-data";
import { ScreenBody, ScreenHeader, SectionHeader, Trend } from "./dashboard-ui";
import { RevenueChart } from "./revenue-chart";

const ACTIVITY_ICON: Record<ActivityItem["kind"], typeof TrendingUp> = {
  cancel: XCircle,
  payment: CreditCard,
  signup: UserPlus,
  upgrade: TrendingUp,
};

const TOP_CUSTOMERS = [...CUSTOMERS]
  .filter((customer) => customer.status !== "canceled")
  .sort((a, b) => b.mrr - a.mrr)
  .slice(0, 7);

/** Swatches follow the chart roles the pie paints with, in order. */
const PLAN_SWATCH = ["bg-chart-1", "bg-chart-2", "bg-chart-3"];

const totalPlanMrr = PLAN_MIX.reduce((sum, plan) => sum + plan.mrr, 0);
const PLAN_DATA = PLAN_MIX.map((plan) => ({
  label: plan.label,
  value: plan.mrr,
}));

export interface OverviewScreenProps {
  onNavigate: (screen: AppScreen) => void;
}

export const OverviewScreen = ({ onNavigate }: OverviewScreenProps) => {
  const [range, setRange] = useState<RangeId>("12m");
  const series =
    REVENUE_SERIES.find((item) => item.id === range) ?? REVENUE_SERIES[0];
  const latest = series.points.at(-1)?.value ?? 0;
  const [firstName] = VIEWER.name.split(" ");

  return (
    <ScreenBody>
      <ScreenHeader
        actions={
          <>
            <SmoothButton
              onClick={() =>
                toast("Pick a custom range", {
                  description: "Wire this to your date picker.",
                })
              }
              type="button"
              variant="outline"
            >
              <CalendarDays aria-hidden="true" />
              Jan 1 – Dec 19, 2026
            </SmoothButton>
            <SmoothButton
              onClick={() =>
                toast.success("Export started", {
                  description: `${series.label} of revenue, as CSV.`,
                })
              }
              type="button"
              variant="outline"
            >
              <Download aria-hidden="true" />
              Export
            </SmoothButton>
          </>
        }
        description={`Welcome back, ${firstName}. Here is how SmoothUI is doing.`}
        title="Overview"
      >
        <ToggleGroupRoot
          aria-label="Revenue range"
          className="self-start"
          onValueChange={(value: string[]) => {
            // Single choice: ignore the click that would clear it.
            if (value[0]) {
              setRange(value[0] as RangeId);
            }
          }}
          value={[range]}
        >
          {REVENUE_SERIES.map((item) => (
            <ToggleGroupItem key={item.id} value={item.id}>
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroupRoot>
      </ScreenHeader>

      {/* Headline figure and its line, with the supporting numbers beside it. */}
      <section
        aria-labelledby="mrr-heading"
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]"
      >
        <div className="grid min-w-0 gap-6 md:grid-cols-[11rem_minmax(0,1fr)]">
          <div>
            <h2
              className="font-medium text-muted-foreground text-sm"
              id="mrr-heading"
            >
              MRR
            </h2>
            <p className="mt-2 flex flex-wrap items-start gap-x-2 gap-y-1">
              <span className="font-semibold text-4xl tabular-nums tracking-tight">
                {formatCurrency(latest)}
              </span>
              <Trend change={series.change} className="mt-1" />
            </p>
            <p className="mt-1 text-muted-foreground text-sm">
              Over the last {series.label}
            </p>
          </div>
          <RevenueChart label={series.label} points={series.points} />
        </div>

        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-1 lg:content-start">
          {SIDE_STATS.map((stat) => (
            <div key={stat.id}>
              <dt className="font-medium text-muted-foreground text-sm">
                {stat.label}
              </dt>
              <dd className="mt-2 flex flex-wrap items-start gap-x-2">
                <span className="font-semibold text-3xl tabular-nums tracking-tight">
                  {stat.format === "percent"
                    ? formatPercent(stat.value)
                    : formatNumber(stat.value)}
                </span>
                <Trend change={stat.change} className="mt-1" />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="start-heading">
            <SectionHeader
              title={<span id="start-heading">Get started</span>}
            />
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <ActionCard
                description="Bring in finance and support, with their own roles."
                icon={<UsersRound aria-hidden="true" size={20} />}
                onClick={() => onNavigate("settings")}
                title="Invite your team"
              />
              <ActionCard
                description="Create an account by hand or import a CSV."
                icon={<UserPlus aria-hidden="true" size={20} />}
                onClick={() => onNavigate("customers")}
                title="Add a customer"
              />
            </div>
          </section>

          <section aria-labelledby="mix-heading">
            <SectionHeader
              description="Where this month's recurring revenue comes from."
              title={<span id="mix-heading">Plan mix</span>}
            />
            <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row">
              <div className="w-44 shrink-0">
                <PieChart
                  aria-label="Recurring revenue by plan this month"
                  cornerRadius={4}
                  data={PLAN_DATA}
                  innerRadius={58}
                  locale="en-US"
                  padAngle={0.03}
                  summary="Growth brings the largest share of recurring revenue."
                  valueFormat={{
                    currency: "USD",
                    maximumFractionDigits: 0,
                    style: "currency",
                  }}
                >
                  {PLAN_DATA.map((slice, index) => (
                    <PieSlice index={index} key={slice.label} />
                  ))}
                  <PieCenter defaultLabel="MRR" />
                </PieChart>
              </div>
              <ul className="w-full flex-1 divide-y divide-border">
                {PLAN_MIX.map((plan, index) => (
                  <li
                    className="flex items-center gap-3 py-3 text-sm"
                    key={plan.id}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        PLAN_SWATCH[index],
                      )}
                    />
                    <span className="font-medium">{plan.label}</span>
                    <span className="text-muted-foreground">
                      {formatNumber(plan.customers)} accounts
                    </span>
                    <span className="ml-auto font-medium tabular-nums">
                      {formatCurrency(plan.mrr)}
                    </span>
                    <span className="w-12 text-right text-muted-foreground tabular-nums">
                      {Math.round((plan.mrr / totalPlanMrr) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-labelledby="activity-heading">
            <SectionHeader
              title={<span id="activity-heading">Recent activity</span>}
            />
            <ol className="divide-y divide-border">
              {ACTIVITY.map((item) => {
                const Icon = ACTIVITY_ICON[item.kind];
                return (
                  <li className="flex items-center gap-4 py-4" key={item.id}>
                    <span className="relative shrink-0">
                      <Avatar alt="" size="lg" src={item.avatar} />
                      <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-background bg-card text-muted-foreground">
                        <Icon aria-hidden="true" size={11} />
                      </span>
                    </span>
                    <p className="min-w-0 flex-1 text-sm">
                      <span className="block font-medium">{item.who}</span>
                      <span className="block text-pretty text-muted-foreground">
                        {item.detail}
                      </span>
                    </p>
                    <span className="shrink-0 text-muted-foreground text-sm">
                      {formatAgo(item.ago)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <section aria-labelledby="top-heading" className="min-w-0">
          <div className="flex items-center justify-between gap-2 border-border border-b pb-5">
            <h2 className="font-semibold text-lg" id="top-heading">
              Top customers
            </h2>
            <SmoothButton
              className="h-auto p-0"
              color="accent"
              onClick={() => onNavigate("customers")}
              type="button"
              variant="link"
            >
              View all
            </SmoothButton>
          </div>
          <ul className="mt-2 flex flex-col">
            {TOP_CUSTOMERS.map((customer) => (
              <li className="flex items-center gap-3 py-3" key={customer.id}>
                <Avatar
                  alt=""
                  size="lg"
                  src={customer.avatar}
                  status={customer.status === "active" ? "online" : "away"}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">
                    {customer.company}
                  </span>
                  <span className="block truncate text-muted-foreground text-sm">
                    {PLAN_LABEL[customer.plan]} since{" "}
                    {formatMonth(customer.joined)}
                  </span>
                </span>
                <span className="font-medium text-sm tabular-nums">
                  {formatCurrency(customer.mrr)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ScreenBody>
  );
};

const ActionCard = ({
  description,
  icon,
  onClick,
  title,
}: {
  description: string;
  icon: ReactNode;
  onClick: () => void;
  title: string;
}) => (
  <button
    className="group state-transition focus-ring flex items-center gap-4 rounded-xl border border-border bg-card p-4 text-left shadow-black/[0.03] shadow-xs outline-none hover:border-foreground/20"
    onClick={onClick}
    type="button"
  >
    <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-background text-foreground shadow-xs">
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{title}</span>
      <span className="mt-0.5 block text-pretty text-muted-foreground text-sm">
        {description}
      </span>
    </span>
    <ArrowUpRight
      aria-hidden="true"
      className="state-transition shrink-0 text-muted-foreground group-hover:text-foreground"
      size={18}
    />
  </button>
);

export default OverviewScreen;
