"use client";

import HeatmapChart, {
  buildHeatmapCalendar,
  HeatmapCells,
  HeatmapLegend,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "@repo/smoothui/components/heatmap-chart";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { toast } from "@repo/smoothui/components/toast";
import {
  Briefcase,
  Clock,
  Globe,
  Mail,
  MapPin,
  PenLine,
  Share2,
} from "lucide-react";
import type { ReactNode } from "react";
import { type AppScreen, VIEWER, WORKSPACE } from "./dashboard-data";
import { ProfileHero, ScreenBody, SectionHeader } from "./dashboard-ui";

const ACTIVITY_YEAR = 2026;
const DAYS_IN_YEAR = 365;

/**
 * A year of sign-ins, generated from a fixed seed so the server and the browser
 * draw the same grid. Weekdays are busier than weekends, the way a work tool's
 * usage actually looks.
 */
const buildActivity = (): { date: Date; value: number }[] => {
  const days: { date: Date; value: number }[] = [];
  let seed = 7;
  for (let offset = 0; offset < DAYS_IN_YEAR; offset++) {
    seed = (seed * 9301 + 49_297) % 233_280;
    const noise = seed / 233_280;
    const date = new Date(ACTIVITY_YEAR, 0, 1 + offset);
    const weekday = date.getDay();
    const isWeekend = weekday === 0 || weekday === 6;
    days.push({ date, value: Math.round(noise * (isWeekend ? 2 : 9)) });
  }
  return days;
};

const ACTIVITY = buildActivity();
const ACTIVITY_WEEKS = buildHeatmapCalendar(ACTIVITY, { weekStartDay: 1 });
const ACTIVE_DAYS = ACTIVITY.filter((day) => day.value > 0).length;

const STATS = [
  { label: "Accounts owned", value: "48" },
  { label: "Invoices sent this year", value: "312" },
  { label: "Days active in 2026", value: String(ACTIVE_DAYS) },
];

export interface ProfileScreenProps {
  onNavigate: (screen: AppScreen) => void;
}

export const ProfileScreen = ({ onNavigate }: ProfileScreenProps) => (
  <div>
    <ProfileHero
      actions={
        <>
          <SmoothButton
            onClick={() =>
              toast("Profile link copied", {
                description: "smoothui.dev/u/zara",
              })
            }
            type="button"
            variant="outline"
          >
            <Share2 aria-hidden="true" />
            Share
          </SmoothButton>
          <SmoothButton
            onClick={() => onNavigate("settings")}
            type="button"
            variant="candy"
          >
            <PenLine aria-hidden="true" />
            Edit profile
          </SmoothButton>
        </>
      }
      subtitle={`${VIEWER.role} at ${WORKSPACE.name}`}
      title={<h1>{VIEWER.name}</h1>}
    />

    <ScreenBody className="pt-0 md:pt-0">
      <dl className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card shadow-black/[0.03] shadow-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {STATS.map((stat) => (
          <div className="px-5 py-4" key={stat.label}>
            <dt className="text-muted-foreground text-sm">{stat.label}</dt>
            <dd className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section aria-labelledby="about-heading">
          <SectionHeader title={<span id="about-heading">About</span>} />
          <p className="mt-5 text-pretty text-muted-foreground">{VIEWER.bio}</p>
          <ul className="mt-6 flex flex-col gap-3 text-sm">
            <Detail icon={<Briefcase aria-hidden="true" size={16} />}>
              {VIEWER.role}
            </Detail>
            <Detail icon={<MapPin aria-hidden="true" size={16} />}>
              {VIEWER.location}
            </Detail>
            <Detail icon={<Clock aria-hidden="true" size={16} />}>
              {VIEWER.timezone.replace("_", " ")}
            </Detail>
            <Detail icon={<Mail aria-hidden="true" size={16} />}>
              {VIEWER.email}
            </Detail>
            <Detail icon={<Globe aria-hidden="true" size={16} />}>
              {VIEWER.website}
            </Detail>
          </ul>
        </section>

        <section aria-labelledby="activity-heading" className="min-w-0">
          <SectionHeader
            description={`Days ${VIEWER.name.split(" ")[0]} signed in during ${ACTIVITY_YEAR}.`}
            title={<span id="activity-heading">Activity</span>}
          />
          <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card p-5 shadow-black/[0.03] shadow-xs">
            <div className="min-w-[44rem]">
              <HeatmapChart
                aria-label={`Sign-ins per day, ${ACTIVITY_YEAR}`}
                data={ACTIVITY_WEEKS}
                locale="en-US"
                summary={`${ACTIVE_DAYS} active days in ${ACTIVITY_YEAR}, busier on weekdays than at weekends.`}
                weekStartDay={1}
              >
                <HeatmapXAxis />
                <HeatmapYAxis />
                <HeatmapCells />
                <HeatmapTooltip />
                <HeatmapLegend />
              </HeatmapChart>
            </div>
          </div>
        </section>
      </div>
    </ScreenBody>
  </div>
);

const Detail = ({
  children,
  icon,
}: {
  children: ReactNode;
  icon: ReactNode;
}) => (
  <li className="flex items-center gap-3">
    <span className="shrink-0 text-muted-foreground">{icon}</span>
    <span className="min-w-0 truncate">{children}</span>
  </li>
);

export default ProfileScreen;
