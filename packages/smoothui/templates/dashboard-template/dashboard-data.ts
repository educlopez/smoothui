import { type Person, somePeople } from "@smoothui/data/people";
import { landscapes } from "@smoothui/data/scenes";

/**
 * Everything the dashboard shows, in one file.
 *
 * Every screen reads from here and nothing else, so replacing this module with
 * calls to your own API is the whole integration. The workspace, its customers
 * and its numbers are fictional; the people are the generated demo cast shared
 * with the rest of SmoothUI.
 */

export type DashboardScreen =
  | "overview"
  | "customers"
  | "profile"
  | "settings"
  | "sign-in"
  | "sign-up"
  | "forgot-password";

export type AppScreen = Extract<
  DashboardScreen,
  "overview" | "customers" | "profile" | "settings"
>;

export type AuthScreen = Exclude<DashboardScreen, AppScreen>;

export const AUTH_SCREENS: readonly AuthScreen[] = [
  "sign-in",
  "sign-up",
  "forgot-password",
];

export const isAuthScreen = (screen: DashboardScreen): screen is AuthScreen =>
  (AUTH_SCREENS as readonly string[]).includes(screen);

export const WORKSPACE = {
  name: "SmoothUI",
  plan: "Growth plan",
} as const;

const avatar = (person: Person, size = 64) =>
  `${person.avatar}?tr=w-${size},h-${size},f-auto`;

// One viewer, fifteen customers, two teammates: no face appears twice.
const [VIEWER_PERSON, ...CAST] = somePeople(18, 2);

/**
 * The landscape on the sidebar announcement. The photos live on smoothui.dev,
 * so the URL is absolute and keeps working after you install the template.
 */
const ANNOUNCEMENT_SCENE =
  landscapes.find((scene) => scene.id === "alpine-dawn") ?? landscapes[0];

export const ANNOUNCEMENT = {
  alt: ANNOUNCEMENT_SCENE.alt,
  photo: `https://smoothui.dev${ANNOUNCEMENT_SCENE.src}`,
};

export interface Viewer {
  avatar: string;
  avatarLarge: string;
  bio: string;
  email: string;
  location: string;
  name: string;
  role: string;
  timezone: string;
  website: string;
}

export const VIEWER: Viewer = {
  avatar: avatar(VIEWER_PERSON),
  avatarLarge: avatar(VIEWER_PERSON, 192),
  bio: "Runs revenue operations at SmoothUI. Owns billing, the plan catalogue and the monthly board numbers.",
  email: VIEWER_PERSON.email,
  location: "Lisbon, Portugal",
  name: VIEWER_PERSON.name,
  role: "Head of Revenue Operations",
  timezone: "Europe/Lisbon",
  website: "smoothui.dev",
};

/* -------------------------------------------------------------------------- */
/*                                  Overview                                  */
/* -------------------------------------------------------------------------- */

export interface Kpi {
  /** Signed change against the previous period, as a fraction. */
  change: number;
  format: "currency" | "number" | "percent";
  id: string;
  label: string;
  /** Lower is better (churn). Flips the colour of the change, not its sign. */
  lowerIsBetter?: boolean;
  value: number;
}

export const KPIS: Kpi[] = [
  {
    change: 0.082,
    format: "currency",
    id: "mrr",
    label: "Monthly recurring revenue",
    value: 48_290,
  },
  {
    change: 0.031,
    format: "number",
    id: "customers",
    label: "Active customers",
    value: 1284,
  },
  {
    change: -0.004,
    format: "percent",
    id: "churn",
    label: "Logo churn",
    lowerIsBetter: true,
    value: 0.019,
  },
  {
    change: 0.047,
    format: "currency",
    id: "arpa",
    label: "Average revenue per account",
    value: 37.6,
  },
];

export interface RevenuePoint {
  /** New business, in dollars of MRR added that month. */
  expansion: number;
  month: string;
  mrr: number;
}

export const REVENUE: RevenuePoint[] = [
  { expansion: 1820, month: "Jan", mrr: 31_240 },
  { expansion: 2140, month: "Feb", mrr: 32_910 },
  { expansion: 1990, month: "Mar", mrr: 34_480 },
  { expansion: 2610, month: "Apr", mrr: 36_120 },
  { expansion: 2380, month: "May", mrr: 37_560 },
  { expansion: 2950, month: "Jun", mrr: 39_830 },
  { expansion: 2210, month: "Jul", mrr: 40_710 },
  { expansion: 3120, month: "Aug", mrr: 42_380 },
  { expansion: 2870, month: "Sep", mrr: 43_920 },
  { expansion: 3340, month: "Oct", mrr: 45_150 },
  { expansion: 3010, month: "Nov", mrr: 46_870 },
  { expansion: 3460, month: "Dec", mrr: 48_290 },
];

export type RangeId = "12m" | "30d" | "7d" | "24h";

export interface SeriesPoint {
  label: string;
  value: number;
}

export interface RevenueSeries {
  /** Change over the range, as a fraction. */
  change: number;
  id: RangeId;
  /** The segmented control's label. */
  label: string;
  points: SeriesPoint[];
  /** Every nth label is drawn on the axis; the rest stay in the tooltip. */
  tickEvery: number;
}

/**
 * A deterministic walk that ends exactly on `end`, so every range finishes on
 * today's MRR and the server and the browser draw the same line.
 */
const walk = (count: number, end: number, drift: number, wobble: number) => {
  let seed = count * 17 + 3;
  const values: number[] = [];
  let value = end;
  for (let index = 0; index < count; index++) {
    values.unshift(Math.round(value));
    seed = (seed * 9301 + 49_297) % 233_280;
    const noise = seed / 233_280 - 0.5;
    value -= drift + noise * wobble;
  }
  return values;
};

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MRR_NOW = 48_290;

const series = (
  id: RangeId,
  label: string,
  labels: string[],
  values: number[],
  tickEvery: number,
): RevenueSeries => ({
  change: (values.at(-1) ?? 0) / (values[0] ?? 1) - 1,
  id,
  label,
  points: labels.map((pointLabel, index) => ({
    label: pointLabel,
    value: values[index],
  })),
  tickEvery,
});

export const REVENUE_SERIES: RevenueSeries[] = [
  series(
    "12m",
    "12 months",
    REVENUE.map((point) => point.month),
    REVENUE.map((point) => point.mrr),
    1,
  ),
  series(
    "30d",
    "30 days",
    Array.from({ length: 30 }, (_, index) =>
      index < 11 ? `Nov ${20 + index}` : `Dec ${index - 10}`,
    ),
    walk(30, MRR_NOW, 48, 260),
    5,
  ),
  series("7d", "7 days", DAY_LABELS, walk(7, MRR_NOW, 52, 220), 1),
  series(
    "24h",
    "24 hours",
    Array.from(
      { length: 24 },
      (_, hour) => `${String(hour).padStart(2, "0")}:00`,
    ),
    walk(24, MRR_NOW, 2, 60),
    4,
  ),
];

export interface SideStat {
  change: number;
  format: "number" | "percent";
  id: string;
  label: string;
  value: number;
}

export const SIDE_STATS: SideStat[] = [
  {
    change: 0.031,
    format: "number",
    id: "customers",
    label: "Active customers",
    value: 1284,
  },
  {
    change: 0.024,
    format: "number",
    id: "paid",
    label: "Paying accounts",
    value: 1061,
  },
  {
    change: 0.042,
    format: "percent",
    id: "conversion",
    label: "Trial conversion",
    value: 0.38,
  },
];

export interface PlanShare {
  customers: number;
  id: Plan;
  label: string;
  mrr: number;
}

export const PLAN_MIX: PlanShare[] = [
  { customers: 712, id: "starter", label: "Starter", mrr: 11_392 },
  { customers: 468, id: "growth", label: "Growth", mrr: 22_932 },
  { customers: 104, id: "scale", label: "Scale", mrr: 13_966 },
];

export interface ActivityItem {
  /** Minutes ago. Rendered relative so the feed never looks stale. */
  ago: number;
  avatar: string;
  detail: string;
  id: string;
  kind: "upgrade" | "signup" | "payment" | "cancel";
  who: string;
}

/* -------------------------------------------------------------------------- */
/*                                  Customers                                 */
/* -------------------------------------------------------------------------- */

export type Plan = "starter" | "growth" | "scale";
export type CustomerStatus = "active" | "trialing" | "past-due" | "canceled";

export interface Customer {
  avatar: string;
  company: string;
  country: string;
  email: string;
  id: string;
  /** ISO date. */
  joined: string;
  mrr: number;
  name: string;
  plan: Plan;
  seats: number;
  status: CustomerStatus;
}

export const PLAN_LABEL: Record<Plan, string> = {
  growth: "Growth",
  scale: "Scale",
  starter: "Starter",
};

export const STATUS_LABEL: Record<CustomerStatus, string> = {
  active: "Active",
  canceled: "Canceled",
  "past-due": "Past due",
  trialing: "Trialing",
};

const COMPANIES = [
  "Brightwater Labs",
  "Copperline",
  "Fernhill Studio",
  "Harbor & Pine",
  "Kestrel Logistics",
  "Lumen Clinics",
  "Meridian Foods",
  "Northgate Legal",
  "Oakmont Realty",
  "Pebble Finance",
  "Quarry Works",
  "Riverbend Health",
  "Saltmarsh Media",
  "Tallgrass Energy",
  "Umber Coffee",
];

const COUNTRIES = [
  "Portugal",
  "Germany",
  "United States",
  "Japan",
  "Canada",
  "Spain",
  "Netherlands",
  "Brazil",
  "United Kingdom",
  "Australia",
  "France",
  "Mexico",
  "Sweden",
  "Ireland",
  "Italy",
];

const PLANS: Plan[] = [
  "growth",
  "starter",
  "scale",
  "growth",
  "starter",
  "growth",
  "scale",
  "starter",
  "growth",
  "starter",
  "growth",
  "scale",
  "starter",
  "growth",
  "starter",
];

const STATUSES: CustomerStatus[] = [
  "active",
  "active",
  "active",
  "trialing",
  "active",
  "past-due",
  "active",
  "canceled",
  "active",
  "trialing",
  "active",
  "active",
  "past-due",
  "active",
  "active",
];

const SEAT_PRICE: Record<Plan, number> = {
  growth: 49,
  scale: 134,
  starter: 16,
};

const SEATS = [12, 4, 38, 9, 3, 14, 22, 2, 7, 5, 18, 41, 6, 11, 3];

const JOINED = [
  "2024-03-14",
  "2025-11-02",
  "2023-08-21",
  "2026-12-04",
  "2025-06-30",
  "2024-10-09",
  "2023-02-17",
  "2025-01-26",
  "2024-07-12",
  "2026-12-11",
  "2025-04-03",
  "2022-11-28",
  "2025-09-15",
  "2024-05-22",
  "2026-02-08",
];

export const CUSTOMERS: Customer[] = CAST.slice(0, COMPANIES.length).map(
  (person, index) => {
    const plan = PLANS[index];
    const status = STATUSES[index];
    const seats = SEATS[index];
    return {
      avatar: avatar(person),
      company: COMPANIES[index],
      country: COUNTRIES[index],
      email: person.email,
      id: person.id,
      joined: JOINED[index],
      // A canceled account still has seats on record but bills nothing.
      mrr: status === "canceled" ? 0 : seats * SEAT_PRICE[plan],
      name: person.name,
      plan,
      seats,
      status,
    };
  },
);

const customer = (index: number) => CUSTOMERS[index];

export const ACTIVITY: ActivityItem[] = [
  {
    ago: 4,
    avatar: customer(2).avatar,
    detail: `${customer(2).company} upgraded to Scale`,
    id: "a1",
    kind: "upgrade",
    who: customer(2).name,
  },
  {
    ago: 26,
    avatar: customer(9).avatar,
    detail: `${customer(9).company} started a trial`,
    id: "a2",
    kind: "signup",
    who: customer(9).name,
  },
  {
    ago: 71,
    avatar: customer(0).avatar,
    detail: `Invoice paid by ${customer(0).company}`,
    id: "a3",
    kind: "payment",
    who: customer(0).name,
  },
  {
    ago: 188,
    avatar: customer(7).avatar,
    detail: `${customer(7).company} canceled their plan`,
    id: "a4",
    kind: "cancel",
    who: customer(7).name,
  },
  {
    ago: 340,
    avatar: customer(11).avatar,
    detail: `${customer(11).company} added 6 seats`,
    id: "a5",
    kind: "upgrade",
    who: customer(11).name,
  },
];

/* -------------------------------------------------------------------------- */
/*                                  Settings                                  */
/* -------------------------------------------------------------------------- */

export type TeamRole = "owner" | "admin" | "member";

export interface TeamMember {
  avatar: string;
  email: string;
  id: string;
  name: string;
  role: TeamRole;
}

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = {
  admin: "Admin",
  member: "Member",
  owner: "Owner",
};

export const TEAM: TeamMember[] = [
  {
    avatar: VIEWER.avatar,
    email: VIEWER.email,
    id: "viewer",
    name: VIEWER.name,
    role: "owner",
  },
  ...CAST.slice(COMPANIES.length, COMPANIES.length + 2).map(
    (person, index) => ({
      avatar: avatar(person),
      email: person.email,
      id: person.id,
      name: person.name,
      role: (index === 0 ? "admin" : "member") as TeamRole,
    }),
  ),
];

export interface NotificationSetting {
  description: string;
  id: string;
  label: string;
  on: boolean;
}

export const NOTIFICATIONS: NotificationSetting[] = [
  {
    description: "A summary of revenue, signups and churn every Monday.",
    id: "weekly-digest",
    label: "Weekly digest",
    on: true,
  },
  {
    description: "When a card fails and an account moves to past due.",
    id: "failed-payments",
    label: "Failed payments",
    on: true,
  },
  {
    description: "When a customer upgrades, downgrades or cancels.",
    id: "plan-changes",
    label: "Plan changes",
    on: false,
  },
  {
    description: "Product news and release notes, about once a month.",
    id: "product-updates",
    label: "Product updates",
    on: false,
  },
];

export interface Session {
  current?: boolean;
  device: string;
  id: string;
  lastSeen: string;
  location: string;
}

export const SESSIONS: Session[] = [
  {
    current: true,
    device: "Safari on macOS",
    id: "s1",
    lastSeen: "Active now",
    location: "Lisbon, Portugal",
  },
  {
    device: "iPhone app",
    id: "s2",
    lastSeen: "2 hours ago",
    location: "Lisbon, Portugal",
  },
  {
    device: "Chrome on Windows",
    id: "s3",
    lastSeen: "Dec 12",
    location: "Porto, Portugal",
  },
];

/* -------------------------------------------------------------------------- */
/*                                 Formatting                                 */
/* -------------------------------------------------------------------------- */

const currency = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});

const currencyCents = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  style: "currency",
});

const integer = new Intl.NumberFormat("en-US");

const percent = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: "percent",
});

const dateFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

export const formatCurrency = (value: number, cents = false) =>
  cents ? currencyCents.format(value) : currency.format(value);

export const formatNumber = (value: number) => integer.format(value);

export const formatPercent = (value: number) => percent.format(value);

export const formatDate = (iso: string) =>
  dateFormat.format(new Date(`${iso}T00:00:00Z`));

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** "Mar 2025", for "customer since" lines. */
export const formatMonth = (iso: string) =>
  monthFormat.format(new Date(`${iso}T00:00:00Z`));

export const formatKpi = (kpi: Kpi) => {
  if (kpi.format === "currency") {
    return formatCurrency(kpi.value, !Number.isInteger(kpi.value));
  }
  if (kpi.format === "percent") {
    return formatPercent(kpi.value);
  }
  return formatNumber(kpi.value);
};

export const formatAgo = (minutes: number) => {
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  const hours = Math.round(minutes / 60);
  return `${hours} h ago`;
};
