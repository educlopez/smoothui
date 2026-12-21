import AuroraCurtain from "@repo/smoothui/components/aurora-curtain";
import Badge, { StatusDot } from "@repo/smoothui/components/badge";
import { cn } from "@repo/smoothui-utils";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { type CustomerStatus, STATUS_LABEL, VIEWER } from "./dashboard-data";

/**
 * Layout pieces shared by every screen. They are plain markup on purpose: each
 * one is a few classes, and keeping them here means the screens read as
 * content, not as styling.
 */

/** The page column every app screen sits in. */
export const ScreenBody = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-6 pb-12 md:px-8 md:pt-8",
      className,
    )}
    {...props}
  />
);

export const ScreenHeader = ({
  actions,
  children,
  description,
  title,
}: {
  actions?: ReactNode;
  /** Rendered under the title row: tabs, a segmented control. */
  children?: ReactNode;
  description?: ReactNode;
  title: ReactNode;
}) => (
  <header className="flex flex-col gap-5">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-balance font-semibold text-2xl tracking-tight md:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
    {children}
  </header>
);

/** A titled section with a rule under it, the way a settings page reads. */
export const SectionHeader = ({
  action,
  className,
  description,
  title,
}: {
  action?: ReactNode;
  className?: string;
  description?: ReactNode;
  title: ReactNode;
}) => (
  <div
    className={cn(
      "flex items-start justify-between gap-4 border-border border-b pb-5",
      className,
    )}
  >
    <div className="min-w-0">
      <h2 className="font-semibold text-lg">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-pretty text-muted-foreground text-sm">
          {description}
        </p>
      ) : null}
    </div>
    {action}
  </div>
);

/** A raised surface for tables and grouped content. */
export const Card = ({ className, ...props }: ComponentProps<"section">) => (
  <section
    className={cn(
      "min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-black/[0.03] shadow-xs",
      className,
    )}
    {...props}
  />
);

/**
 * A signed change next to a figure. Colour follows whether the move is good,
 * not its sign: churn going down is green.
 */
export const Trend = ({
  change,
  className,
  lowerIsBetter = false,
  points = false,
}: {
  change: number;
  className?: string;
  lowerIsBetter?: boolean;
  /** Percentage points rather than a relative change (for rates). */
  points?: boolean;
}) => {
  const isGood = lowerIsBetter ? change <= 0 : change >= 0;
  const Icon = change >= 0 ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium text-sm tabular-nums",
        isGood ? "text-green-ink" : "text-destructive-ink",
        className,
      )}
    >
      <Icon aria-hidden="true" size={16} />
      <span className="sr-only">{change >= 0 ? "Up" : "Down"} </span>
      {Math.abs(change * 100).toFixed(1)}
      {points ? " pt" : "%"}
    </span>
  );
};

const STATUS_DOT: Record<
  CustomerStatus,
  "online" | "away" | "busy" | "offline"
> = {
  active: "online",
  canceled: "offline",
  "past-due": "busy",
  trialing: "away",
};

/** An outlined pill with a presence dot: quieter than a filled badge in a row. */
export const StatusBadge = ({ status }: { status: CustomerStatus }) => (
  <Badge className="gap-1.5 bg-card font-medium" variant="outline">
    <StatusDot size="sm" status={STATUS_DOT[status]} />
    {STATUS_LABEL[status]}
  </Badge>
);

/** A small grey count next to a heading or a tab. */
export const Count = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <Badge
    className={cn("bg-card font-medium tabular-nums", className)}
    size="sm"
    variant="outline"
  >
    {children}
  </Badge>
);

/**
 * One settings row: the label and its hint on the left, the control on the
 * right. Stacks on narrow screens.
 */
export const FormRow = ({
  children,
  description,
  htmlFor,
  label,
  labelId,
}: {
  children: ReactNode;
  description?: ReactNode;
  /** Point the label at a native control. */
  htmlFor?: string;
  label: ReactNode;
  /** For controls that are labelled by id instead (selects, switches). */
  labelId?: string;
}) => (
  <div className="grid gap-x-8 gap-y-2 border-border border-b py-5 md:grid-cols-[minmax(0,17.5rem)_minmax(0,32rem)]">
    <div>
      {htmlFor ? (
        <label className="font-medium text-sm" htmlFor={htmlFor} id={labelId}>
          {label}
        </label>
      ) : (
        <p className="font-medium text-sm" id={labelId}>
          {label}
        </p>
      )}
      {description ? (
        <p className="mt-0.5 text-pretty text-muted-foreground text-sm">
          {description}
        </p>
      ) : null}
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

/**
 * The cover, avatar and name that open the profile and settings screens. The
 * cover is a live aurora in the brand colours; it falls back to a CSS gradient
 * where WebGL is off, and holds still under reduced motion.
 */
export const ProfileHero = ({
  actions,
  avatar = VIEWER.avatarLarge,
  subtitle,
  title,
}: {
  actions?: ReactNode;
  avatar?: string;
  subtitle?: ReactNode;
  title: ReactNode;
}) => (
  <div className="mx-auto w-full max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
    <AuroraCurtain
      blur={0.7}
      className="h-32 overflow-hidden rounded-2xl md:h-48"
      colors={[
        "--color-brand",
        "--color-smooth-300",
        "--color-brand-secondary",
      ]}
      intensity={0.8}
      noise={0.15}
      speed={0.6}
    />
    <div className="flex flex-col gap-4 px-2 pb-8 sm:flex-row sm:items-end md:px-6">
      <img
        alt=""
        className="relative z-10 -mt-12 size-24 shrink-0 rounded-full object-cover shadow-black/10 shadow-lg ring-4 ring-background md:-mt-16 md:size-36"
        height={144}
        src={avatar}
        width={144}
      />
      <div className="min-w-0 flex-1 sm:pb-1">
        <div className="truncate font-semibold text-2xl tracking-tight">
          {title}
        </div>
        {subtitle ? (
          <p className="truncate text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap gap-3 sm:pb-1">{actions}</div>
      ) : null}
    </div>
  </div>
);
