"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
} from "@repo/smoothui/components/dialog";
import Input from "@repo/smoothui/components/input";
import Meter from "@repo/smoothui/components/meter";
import { Radio, RadioGroup } from "@repo/smoothui/components/radio-group";
import Select from "@repo/smoothui/components/select";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import Switch from "@repo/smoothui/components/switch";
import {
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsRoot,
  TabsTab,
} from "@repo/smoothui/components/tabs";
import Textarea from "@repo/smoothui/components/textarea";
import { toast } from "@repo/smoothui/components/toast";
import {
  CircleCheck,
  Download,
  Laptop,
  Share2,
  Smartphone,
  Trash2,
} from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import {
  type AppScreen,
  formatCurrency,
  NOTIFICATIONS,
  SESSIONS,
  TEAM,
  TEAM_ROLE_LABEL,
  type TeamMember,
  type TeamRole,
  VIEWER,
  WORKSPACE,
} from "./dashboard-data";
import {
  Count,
  FormRow,
  ProfileHero,
  ScreenBody,
  SectionHeader,
} from "./dashboard-ui";

const TIMEZONES = [
  { label: "Lisbon (GMT+0)", value: "Europe/Lisbon" },
  { label: "Madrid (GMT+1)", value: "Europe/Madrid" },
  { label: "New York (GMT−5)", value: "America/New_York" },
  { label: "San Francisco (GMT−8)", value: "America/Los_Angeles" },
  { label: "Tokyo (GMT+9)", value: "Asia/Tokyo" },
];

const CURRENCIES = [
  { label: "US dollar (USD)", value: "usd" },
  { label: "Euro (EUR)", value: "eur" },
  { label: "Pound sterling (GBP)", value: "gbp" },
];

const ROLE_OPTIONS = (["admin", "member"] as const).map((role) => ({
  label: TEAM_ROLE_LABEL[role],
  value: role,
}));

const INVOICES = [
  { amount: 1176, date: "Dec 1, 2026", id: "INV-2041" },
  { amount: 1176, date: "Nov 1, 2026", id: "INV-1987" },
  { amount: 1029, date: "Oct 1, 2026", id: "INV-1932" },
];

const BIO_LIMIT = 160;
const PASSWORD_MIN = 8;

export interface SettingsScreenProps {
  onNavigate: (screen: AppScreen) => void;
  onSignOut: () => void;
}

export const SettingsScreen = ({
  onNavigate,
  onSignOut,
}: SettingsScreenProps) => {
  const tabs = [
    { label: "My details", value: "details" },
    { label: "Password", value: "password" },
    { count: TEAM.length, label: "Team", value: "team" },
    { label: "Plan", value: "plan" },
    { label: "Notifications", value: "notifications" },
    { label: "Workspace", value: "workspace" },
  ];

  return (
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
              onClick={() => onNavigate("profile")}
              type="button"
              variant="candy"
            >
              View profile
            </SmoothButton>
          </>
        }
        subtitle={VIEWER.email}
        title={VIEWER.name}
      />

      <ScreenBody className="pt-0 md:pt-0">
        <h1 className="sr-only">Settings</h1>
        <TabsRoot defaultValue="details">
          <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <TabsList className="w-full" variant="underline">
              {tabs.map((tab) => (
                <TabsTab key={tab.value} value={tab.value}>
                  {tab.label}
                  {tab.count ? <Count>{tab.count}</Count> : null}
                </TabsTab>
              ))}
              <TabsIndicator />
            </TabsList>
          </div>

          <TabsPanel className="pt-8 text-foreground" value="details">
            <DetailsSettings />
          </TabsPanel>
          <TabsPanel className="pt-8 text-foreground" value="password">
            <PasswordSettings onSignOut={onSignOut} />
          </TabsPanel>
          <TabsPanel className="pt-8 text-foreground" value="team">
            <TeamSettings />
          </TabsPanel>
          <TabsPanel className="pt-8 text-foreground" value="plan">
            <PlanSettings />
          </TabsPanel>
          <TabsPanel className="pt-8 text-foreground" value="notifications">
            <NotificationSettings />
          </TabsPanel>
          <TabsPanel className="pt-8 text-foreground" value="workspace">
            <WorkspaceSettings />
          </TabsPanel>
        </TabsRoot>
      </ScreenBody>
    </div>
  );
};

/* -------------------------------------------------------------------------- */

const FormActions = ({
  children = "Save changes",
  onCancel,
}: {
  children?: ReactNode;
  onCancel?: () => void;
}) => (
  <div className="flex justify-end gap-3 pt-5">
    <SmoothButton onClick={onCancel} type="reset" variant="outline">
      Cancel
    </SmoothButton>
    <SmoothButton type="submit" variant="candy">
      {children}
    </SmoothButton>
  </div>
);

const Section = ({
  action,
  children,
  description,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  title: ReactNode;
}) => (
  <section className="flex flex-col">
    <SectionHeader action={action} description={description} title={title} />
    {children}
  </section>
);

const DetailsSettings = () => {
  const [bio, setBio] = useState(VIEWER.bio);
  const [timezone, setTimezone] = useState(VIEWER.timezone);
  const [firstName, ...rest] = VIEWER.name.split(" ");

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast.success("Details saved", {
      description: "Your teammates will see the changes right away.",
    });
  };

  return (
    <form
      onReset={() => {
        // The browser resets the plain inputs; these two are controlled.
        setBio(VIEWER.bio);
        setTimezone(VIEWER.timezone);
      }}
      onSubmit={save}
    >
      <Section
        description="Update your photo and personal details here."
        title="Personal info"
      >
        <FormRow label="Name" labelId="details-name">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              aria-label="First name"
              autoComplete="given-name"
              defaultValue={firstName}
              name="first-name"
              required
            />
            <Input
              aria-label="Last name"
              autoComplete="family-name"
              defaultValue={rest.join(" ")}
              name="last-name"
              required
            />
          </div>
        </FormRow>
        <FormRow htmlFor="details-email" label="Email address">
          <Input
            autoComplete="email"
            defaultValue={VIEWER.email}
            id="details-email"
            name="email"
            required
            type="email"
          />
        </FormRow>
        <FormRow
          description="This will be displayed on your profile."
          label="Your photo"
          labelId="details-photo"
        >
          <div className="flex items-center gap-4">
            <img
              alt=""
              className="size-16 shrink-0 rounded-full object-cover"
              height={64}
              src={VIEWER.avatarLarge}
              width={64}
            />
            <SmoothButton
              onClick={() =>
                toast("Upload a new photo", {
                  description: "Connect this button to your file storage.",
                })
              }
              type="button"
              variant="outline"
            >
              Replace
            </SmoothButton>
            <SmoothButton
              className="text-muted-foreground"
              onClick={() => toast("Photo removed")}
              type="button"
              variant="ghost"
            >
              Remove
            </SmoothButton>
          </div>
        </FormRow>
        <FormRow htmlFor="details-role" label="Role">
          <Input
            autoComplete="organization-title"
            defaultValue={VIEWER.role}
            id="details-role"
            name="role"
          />
        </FormRow>
        <FormRow label="Timezone" labelId="details-timezone">
          <Select
            aria-labelledby="details-timezone"
            onValueChange={setTimezone}
            options={TIMEZONES}
            value={timezone}
          />
        </FormRow>
        <FormRow
          description="Write a short introduction."
          htmlFor="details-bio"
          label="Bio"
        >
          <Textarea
            id="details-bio"
            maxLength={BIO_LIMIT}
            name="bio"
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            value={bio}
          />
          <p className="mt-1.5 text-muted-foreground text-sm tabular-nums">
            {BIO_LIMIT - bio.length} characters left
          </p>
        </FormRow>
      </Section>
      <FormActions />
    </form>
  );
};

const PasswordSettings = ({ onSignOut }: { onSignOut: () => void }) => {
  const [sessions, setSessions] = useState(SESSIONS);
  const [twoFactor, setTwoFactor] = useState(true);
  const [next, setNext] = useState("");
  const [error, setError] = useState<string>();

  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const confirm = String(new FormData(form).get("confirm-password") ?? "");
    if (confirm !== next) {
      setError("The two new passwords don't match.");
      return;
    }
    setError(undefined);
    setNext("");
    form.reset();
    toast.success("Password updated", {
      description: "Other devices will be asked to sign in again.",
    });
  };

  const isLongEnough = next.length >= PASSWORD_MIN;

  return (
    <div className="flex flex-col gap-12">
      <form
        onReset={() => {
          setNext("");
          setError(undefined);
        }}
        onSubmit={changePassword}
      >
        <Section
          description="Enter your current password to change it."
          title="Password"
        >
          <FormRow htmlFor="current-password" label="Current password">
            <Input
              autoComplete="current-password"
              id="current-password"
              name="current-password"
              required
              type="password"
            />
          </FormRow>
          <FormRow htmlFor="new-password" label="New password">
            <Input
              aria-describedby="new-password-hint"
              autoComplete="new-password"
              id="new-password"
              minLength={PASSWORD_MIN}
              name="new-password"
              onChange={(event) => setNext(event.target.value)}
              required
              type="password"
              value={next}
            />
            <p
              className={
                isLongEnough
                  ? "mt-1.5 flex items-center gap-1.5 text-green-ink text-sm"
                  : "mt-1.5 flex items-center gap-1.5 text-muted-foreground text-sm"
              }
              id="new-password-hint"
            >
              <CircleCheck aria-hidden="true" size={15} />
              Must be at least {PASSWORD_MIN} characters.
            </p>
          </FormRow>
          <FormRow htmlFor="confirm-password" label="Confirm new password">
            <Input
              aria-describedby={error ? "confirm-password-error" : undefined}
              aria-invalid={error ? true : undefined}
              autoComplete="new-password"
              id="confirm-password"
              name="confirm-password"
              required
              type="password"
            />
            {error ? (
              <p
                className="mt-1.5 text-destructive-ink text-sm"
                id="confirm-password-error"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </FormRow>
          <FormRow
            description="Ask for a code from your authenticator app at sign-in."
            label="Two-factor authentication"
            labelId="security-2fa"
          >
            <Switch
              aria-labelledby="security-2fa"
              checked={twoFactor}
              onCheckedChange={(on: boolean) => {
                setTwoFactor(on);
                toast(on ? "Two-factor on" : "Two-factor off");
              }}
            />
          </FormRow>
        </Section>
        <FormActions>Update password</FormActions>
      </form>

      <Section
        action={
          <SmoothButton
            onClick={onSignOut}
            size="sm"
            type="button"
            variant="outline"
          >
            Sign out everywhere
          </SmoothButton>
        }
        description={
          <>
            We'll alert you at{" "}
            <span className="font-medium text-foreground">{VIEWER.email}</span>{" "}
            if there is unusual activity on your account.
          </>
        }
        title="Where you're signed in"
      >
        <ul className="divide-y divide-border">
          {sessions.map((session) => {
            const Icon = session.device.includes("iPhone")
              ? Smartphone
              : Laptop;
            return (
              <li className="flex items-center gap-4 py-4" key={session.id}>
                <Icon
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground"
                  size={22}
                />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {session.device}
                    {session.current ? (
                      <Badge className="gap-1.5 bg-card" variant="outline">
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-success"
                        />
                        Active now
                      </Badge>
                    ) : null}
                  </p>
                  <p className="text-muted-foreground">
                    {session.location} · {session.lastSeen}
                  </p>
                </div>
                {session.current ? null : (
                  <SmoothButton
                    onClick={() => {
                      setSessions((current) =>
                        current.filter((item) => item.id !== session.id),
                      );
                      toast(`Signed out of ${session.device}`);
                    }}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    Revoke
                  </SmoothButton>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
};

const TeamSettings = () => {
  // TEAM already lists the viewer as its owner.
  const [members, setMembers] = useState<TeamMember[]>(TEAM);

  const invite = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("invite") ?? "").trim();
    form.reset();
    toast.success("Invitation sent", {
      description: `${email} can join ${WORKSPACE.name} for the next 7 days.`,
    });
  };

  return (
    <Section
      description="Owners and admins can change billing and delete the workspace."
      title="Team members"
    >
      <form onSubmit={invite}>
        <FormRow
          description="They get an email with a link that lasts 7 days."
          htmlFor="invite-email"
          label="Invite by email"
        >
          <div className="flex flex-wrap gap-3">
            <div className="min-w-0 flex-1 basis-56">
              <Input
                autoComplete="off"
                id="invite-email"
                name="invite"
                placeholder="name@company.com"
                required
                type="email"
              />
            </div>
            <SmoothButton type="submit" variant="candy">
              Send invite
            </SmoothButton>
          </div>
        </FormRow>
      </form>
      <ul className="divide-y divide-border">
        {members.map((member) => (
          <li className="flex items-center gap-3 py-4" key={member.id}>
            <Avatar
              alt=""
              fallback={member.name.slice(0, 1)}
              size="lg"
              src={member.avatar}
            />
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{member.name}</p>
              <p className="truncate text-muted-foreground">{member.email}</p>
            </div>
            {member.role === "owner" ? (
              <span className="px-3 text-muted-foreground text-sm">Owner</span>
            ) : (
              <div className="w-32 shrink-0">
                <Select
                  aria-label={`Role for ${member.name}`}
                  onValueChange={(role) => {
                    setMembers((current) =>
                      current.map((item) =>
                        item.id === member.id
                          ? { ...item, role: role as TeamRole }
                          : item,
                      ),
                    );
                    toast(
                      `${member.name} is now ${role === "admin" ? "an admin" : "a member"}`,
                    );
                  }}
                  options={ROLE_OPTIONS}
                  size="sm"
                  value={member.role}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
};

const PlanSettings = () => (
  <div className="flex flex-col gap-12">
    <Section
      description="Your plan, what it includes and how much of it you use."
      title="Plan"
    >
      <div className="grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-black/[0.03] shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 font-semibold">
                {WORKSPACE.plan}
                <Badge className="bg-card" variant="outline">
                  Annual
                </Badge>
              </p>
              <p className="mt-1 text-muted-foreground text-sm">
                Renews on January 1, 2027.
              </p>
            </div>
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {formatCurrency(1176)}
              <span className="font-normal text-muted-foreground text-sm">
                {" "}
                /mo
              </span>
            </p>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-3 border-border border-t pt-4">
            <SmoothButton
              onClick={() => toast("Opening the billing portal…")}
              type="button"
              variant="outline"
            >
              Manage billing
            </SmoothButton>
            <SmoothButton
              onClick={() =>
                toast.success("Upgrade requested", {
                  description: "Sales will reach out about the Scale plan.",
                })
              }
              type="button"
              variant="candy"
            >
              Upgrade plan
            </SmoothButton>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-6 rounded-xl border border-border bg-card p-5 shadow-black/[0.03] shadow-xs">
          <Usage label="Seats" max={30} unit="seats" value={24} />
          <Usage
            label="Tracked customers"
            max={2000}
            unit="customers"
            value={1284}
          />
        </div>
      </div>
    </Section>

    <Section description="Download past invoices." title="Billing history">
      <ul className="divide-y divide-border">
        {INVOICES.map((invoice) => (
          <li className="flex items-center gap-4 py-4 text-sm" key={invoice.id}>
            <span className="font-medium tabular-nums">{invoice.id}</span>
            <span className="text-muted-foreground">{invoice.date}</span>
            <Badge className="ml-auto gap-1.5 bg-card" variant="outline">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-success"
              />
              Paid
            </Badge>
            <span className="w-20 text-right font-medium tabular-nums">
              {formatCurrency(invoice.amount)}
            </span>
            <SmoothButton
              aria-label={`Download ${invoice.id}`}
              className="text-muted-foreground"
              onClick={() => toast(`${invoice.id}.pdf downloaded`)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Download aria-hidden="true" />
            </SmoothButton>
          </li>
        ))}
      </ul>
    </Section>
  </div>
);

const Usage = ({
  label,
  max,
  unit,
  value,
}: {
  label: string;
  max: number;
  unit: string;
  value: number;
}) => (
  <div className="grid gap-2">
    <div className="flex items-baseline justify-between gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <span className="text-muted-foreground tabular-nums">
        {value.toLocaleString("en-US")} of {max.toLocaleString("en-US")} {unit}
      </span>
    </div>
    <Meter aria-label={`${label} used`} max={max} value={value} />
  </div>
);

const NotificationSettings = () => {
  const [settings, setSettings] = useState(NOTIFICATIONS);
  const [channel, setChannel] = useState("email");

  return (
    <Section
      description="Choose what reaches you. Billing failures are on by default."
      title="Notifications"
    >
      {settings.map((setting) => (
        <FormRow
          description={setting.description}
          key={setting.id}
          label={setting.label}
          labelId={`notify-${setting.id}`}
        >
          <Switch
            aria-labelledby={`notify-${setting.id}`}
            checked={setting.on}
            onCheckedChange={(on: boolean) => {
              setSettings((current) =>
                current.map((item) =>
                  item.id === setting.id ? { ...item, on } : item,
                ),
              );
              toast(`${setting.label} ${on ? "on" : "off"}`);
            }}
          />
        </FormRow>
      ))}
      <FormRow
        description="Where urgent alerts go when something needs you today."
        label="Urgent alerts"
        labelId="notify-urgent"
      >
        <RadioGroup
          aria-labelledby="notify-urgent"
          onValueChange={setChannel}
          value={channel}
        >
          <Radio value="email">Email only</Radio>
          <Radio value="push">Email and mobile push</Radio>
          <Radio value="none">Don't send urgent alerts</Radio>
        </RadioGroup>
      </FormRow>
    </Section>
  );
};

const WorkspaceSettings = () => {
  const [currency, setCurrency] = useState("usd");

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast.success("Workspace updated", {
      description: "Changes apply to the whole workspace.",
    });
  };

  return (
    <div className="flex flex-col gap-12">
      <form onReset={() => setCurrency("usd")} onSubmit={save}>
        <Section
          description="Shown on invoices, emails and the sign-in screen."
          title="Workspace"
        >
          <FormRow htmlFor="workspace-name" label="Workspace name">
            <Input
              defaultValue={WORKSPACE.name}
              id="workspace-name"
              name="workspace"
              required
            />
          </FormRow>
          <FormRow
            description="Every figure in the dashboard is shown in it."
            label="Reporting currency"
            labelId="workspace-currency"
          >
            <Select
              aria-labelledby="workspace-currency"
              onValueChange={setCurrency}
              options={CURRENCIES}
              value={currency}
            />
          </FormRow>
        </Section>
        <FormActions />
      </form>

      <Section
        description="Deletes every customer record, invoice and report. This cannot be undone."
        title="Delete workspace"
      >
        <div className="pt-5">
          <AlertDialog
            description={`All of ${WORKSPACE.name}'s data is removed for good. Your team loses access immediately.`}
            footer={
              <>
                <AlertDialogCancel>Keep workspace</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-fg hover:bg-destructive-hover"
                  onClick={() =>
                    toast.error("Deletion scheduled", {
                      description:
                        "Nothing is deleted in this template. Wire this to your API.",
                    })
                  }
                >
                  Delete workspace
                </AlertDialogAction>
              </>
            }
            title={`Delete ${WORKSPACE.name}?`}
            trigger={
              <SmoothButton type="button" variant="destructive">
                <Trash2 aria-hidden="true" />
                Delete workspace
              </SmoothButton>
            }
          />
        </div>
      </Section>
    </div>
  );
};

export default SettingsScreen;
