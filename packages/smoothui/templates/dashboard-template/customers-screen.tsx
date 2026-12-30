"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Checkbox from "@repo/smoothui/components/checkbox";
import Dialog from "@repo/smoothui/components/dialog";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import Empty from "@repo/smoothui/components/empty";
import Field, { FieldLabel } from "@repo/smoothui/components/field";
import Input from "@repo/smoothui/components/input";
import Pagination from "@repo/smoothui/components/pagination";
import Select from "@repo/smoothui/components/select";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import {
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsRoot,
  TabsTab,
} from "@repo/smoothui/components/tabs";
import { toast } from "@repo/smoothui/components/toast";
import { cn } from "@repo/smoothui-utils";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Copy,
  Download,
  Mail,
  MoreHorizontal,
  Plus,
  Search,
  SearchX,
} from "lucide-react";
import {
  type Dispatch,
  type FormEvent,
  type SetStateAction,
  useMemo,
  useState,
} from "react";
import {
  type Customer,
  type CustomerStatus,
  formatCurrency,
  formatDate,
  formatNumber,
  PLAN_LABEL,
  type Plan,
} from "./dashboard-data";
import {
  Card,
  Count,
  ScreenBody,
  ScreenHeader,
  StatusBadge,
} from "./dashboard-ui";

const PAGE_SIZE = 8;

type SortKey = "name" | "mrr" | "joined";
type SortDirection = "ascending" | "descending";

const STATUS_FILTERS: { label: string; value: CustomerStatus | "all" }[] = [
  { label: "All customers", value: "all" },
  { label: "Active", value: "active" },
  { label: "Trialing", value: "trialing" },
  { label: "Past due", value: "past-due" },
  { label: "Canceled", value: "canceled" },
];

const PLAN_OPTIONS = (Object.keys(PLAN_LABEL) as Plan[]).map((plan) => ({
  label: PLAN_LABEL[plan],
  value: plan,
}));

const PLAN_FILTERS = [{ label: "All plans", value: "all" }, ...PLAN_OPTIONS];

// New customers get a face from further along the demo cast.
const NEW_CUSTOMER_FACES = somePeople(6, 40);

const compare = (a: Customer, b: Customer, key: SortKey) => {
  if (key === "mrr") {
    return a.mrr - b.mrr;
  }
  if (key === "joined") {
    return a.joined.localeCompare(b.joined);
  }
  return a.company.localeCompare(b.company);
};

export interface CustomersScreenProps {
  customers: Customer[];
  onCustomersChange: Dispatch<SetStateAction<Customer[]>>;
}

export const CustomersScreen = ({
  customers,
  onCustomersChange,
}: CustomersScreenProps) => {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [plan, setPlan] = useState<string>("all");
  const [sort, setSort] = useState<{ direction: SortDirection; key: SortKey }>({
    direction: "descending",
    key: "mrr",
  });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = customers.filter((customer) => {
      if (status !== "all" && customer.status !== status) {
        return false;
      }
      if (plan !== "all" && customer.plan !== plan) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return [customer.name, customer.company, customer.email]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
    const sign = sort.direction === "ascending" ? 1 : -1;
    return rows.sort((a, b) => compare(a, b, sort.key) * sign);
  }, [customers, plan, query, sort, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // Rows hidden by a filter stay out of the count and out of the export.
  const selectedCount = filtered.filter((row) => selected.has(row.id)).length;
  const pageIds = rows.map((row) => row.id);
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;
  const allOnPage = rows.length > 0 && selectedOnPage === rows.length;

  const resetPage = () => setPage(1);

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? {
            direction:
              current.direction === "ascending" ? "descending" : "ascending",
            key,
          }
        : { direction: key === "name" ? "ascending" : "descending", key },
    );
  };

  const toggleRow = (id: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const togglePage = (checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of pageIds) {
        if (checked) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  };

  const cancel = (customer: Customer) => {
    onCustomersChange((current) =>
      current.map((row) =>
        row.id === customer.id ? { ...row, mrr: 0, status: "canceled" } : row,
      ),
    );
    toast({
      description: `${customer.company} keeps access until the end of the billing period.`,
      title: "Subscription canceled",
    });
  };

  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setPlan("all");
    resetPage();
  };

  const rowActions = (customer: Customer): DropdownMenuItemConfig[] => [
    {
      icon: <Copy aria-hidden="true" size={14} />,
      key: "copy",
      label: "Copy email",
      onSelect: () => {
        navigator.clipboard?.writeText(customer.email).catch(() => undefined);
        toast("Email copied", { description: customer.email });
      },
    },
    {
      icon: <Mail aria-hidden="true" size={14} />,
      key: "invoice",
      label: "Send latest invoice",
      onSelect: () =>
        toast.success("Invoice sent", {
          description: `Emailed to ${customer.email}.`,
        }),
    },
    { key: "sep", label: "", separator: true },
    {
      disabled: customer.status === "canceled",
      icon: <Ban aria-hidden="true" size={14} />,
      key: "cancel",
      label: "Cancel subscription",
      onSelect: () => cancel(customer),
      variant: "destructive",
    },
  ];

  const addCustomer = (customer: Customer) => {
    onCustomersChange((current) => [customer, ...current]);
    setIsAddOpen(false);
    setSort({ direction: "descending", key: "joined" });
    resetPage();
    toast.success("Customer added", {
      description: `${customer.company} is on a 14-day trial.`,
    });
  };

  return (
    <ScreenBody>
      <ScreenHeader
        actions={
          <>
            <SmoothButton
              onClick={() =>
                toast.success("Export ready", {
                  description: `${formatNumber(filtered.length)} customers in customers.csv.`,
                })
              }
              type="button"
              variant="outline"
            >
              <Download aria-hidden="true" size={15} />
              Export
            </SmoothButton>
            <SmoothButton
              onClick={() => setIsAddOpen(true)}
              type="button"
              variant="candy"
            >
              <Plus aria-hidden="true" size={15} />
              Add customer
            </SmoothButton>
          </>
        }
        description="Every account, its plan and what it bills each month."
        title="Customers"
      >
        <TabsRoot
          onValueChange={(value) => {
            if (typeof value !== "string") {
              return;
            }
            setStatus(value);
            resetPage();
          }}
          value={status}
        >
          <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <TabsList variant="underline">
              {STATUS_FILTERS.map((filter) => (
                <TabsTab key={filter.value} value={filter.value}>
                  {filter.label}
                </TabsTab>
              ))}
              <TabsIndicator />
            </TabsList>
          </div>
          {/* One panel, whatever the tab: the table below is its content. */}
          <TabsPanel className="p-0" value={status} />
        </TabsRoot>
      </ScreenHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 max-w-sm flex-1 basis-40">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            size={14}
          />
          <Input
            aria-label="Search customers"
            className="pl-8"
            onChange={(event) => {
              setQuery(event.target.value);
              resetPage();
            }}
            placeholder="Search by name, company or email"
            type="search"
            value={query}
          />
        </div>
        <div className="ml-auto w-36 shrink-0">
          <Select
            aria-label="Filter by plan"
            onValueChange={(value) => {
              setPlan(value);
              resetPage();
            }}
            options={PLAN_FILTERS}
            value={plan}
          />
        </div>
      </div>

      <Card>
        <div className="flex items-center gap-2 px-5 py-4">
          <h2 className="font-semibold text-lg">
            {STATUS_FILTERS.find((filter) => filter.value === status)?.label}
          </h2>
          <Count>
            {formatNumber(filtered.length)}{" "}
            {filtered.length === 1 ? "account" : "accounts"}
          </Count>
        </div>

        {selectedCount > 0 ? (
          <div className="flex items-center gap-3 border-border border-b bg-primary px-4 py-2 text-primary-foreground text-sm">
            <span aria-live="polite" className="font-medium">
              {selectedCount} selected
            </span>
            <SmoothButton
              className="ml-auto"
              onClick={() =>
                toast.success("Export ready", {
                  description: `${selectedCount} ${selectedCount === 1 ? "customer" : "customers"} in customers.csv.`,
                })
              }
              size="sm"
              type="button"
              variant="ghost"
            >
              Export selected
            </SmoothButton>
            <SmoothButton
              onClick={() => setSelected(new Set())}
              size="sm"
              type="button"
              variant="ghost"
            >
              Clear
            </SmoothButton>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <Empty
            action={
              <SmoothButton
                onClick={clearFilters}
                type="button"
                variant="outline"
              >
                Clear filters
              </SmoothButton>
            }
            className="py-16"
            description="Try another name, or widen the status and plan filters."
            icon={<SearchX aria-hidden="true" />}
            title="No customers match"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-sm">
              <caption className="sr-only">
                Customers, sorted by {sort.key} {sort.direction}
              </caption>
              <thead className="bg-muted/50 text-left text-muted-foreground text-xs">
                <tr className="border-border border-y">
                  <th className="w-12 py-2.5 pl-5" scope="col">
                    <Checkbox
                      aria-label="Select all customers on this page"
                      checked={allOnPage}
                      indeterminate={selectedOnPage > 0 && !allOnPage}
                      onCheckedChange={(checked: boolean) =>
                        togglePage(checked)
                      }
                    />
                  </th>
                  <SortableHeader
                    label="Customer"
                    onSort={toggleSort}
                    sort={sort}
                    sortKey="name"
                  />
                  <th className="px-3 py-2.5 font-medium" scope="col">
                    Plan
                  </th>
                  <th className="px-3 py-2.5 font-medium" scope="col">
                    Status
                  </th>
                  <SortableHeader
                    align="right"
                    label="MRR"
                    onSort={toggleSort}
                    sort={sort}
                    sortKey="mrr"
                  />
                  <th
                    className="px-3 py-2.5 text-right font-medium"
                    scope="col"
                  >
                    Seats
                  </th>
                  <SortableHeader
                    label="Joined"
                    onSort={toggleSort}
                    sort={sort}
                    sortKey="joined"
                  />
                  <th className="px-3 py-2.5 font-medium" scope="col">
                    Contact
                  </th>
                  <th className="w-12 py-2.5 pr-4" scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((customer) => {
                  const isSelected = selected.has(customer.id);
                  return (
                    <tr
                      className={cn(
                        "state-transition hover:bg-muted/50",
                        isSelected && "bg-muted/60",
                      )}
                      data-selected={isSelected || undefined}
                      key={customer.id}
                    >
                      <td className="py-4 pl-5">
                        <Checkbox
                          aria-label={`Select ${customer.company}`}
                          checked={isSelected}
                          onCheckedChange={(checked: boolean) =>
                            toggleRow(customer.id, checked)
                          }
                        />
                      </td>
                      <td className="px-3 py-4">
                        <p className="truncate font-medium">
                          {customer.company}
                        </p>
                        <p className="truncate text-muted-foreground">
                          {customer.country}
                        </p>
                      </td>
                      <td className="px-3 py-4">{PLAN_LABEL[customer.plan]}</td>
                      <td className="px-3 py-4">
                        <StatusBadge status={customer.status} />
                      </td>
                      <td className="px-3 py-4 text-right font-medium tabular-nums">
                        {formatCurrency(customer.mrr)}
                      </td>
                      <td className="px-3 py-4 text-right text-muted-foreground tabular-nums">
                        {customer.seats}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-muted-foreground">
                        {formatDate(customer.joined)}
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            alt=""
                            fallback={customer.name.slice(0, 1)}
                            size="lg"
                            src={customer.avatar}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {customer.name}
                            </p>
                            <p className="truncate text-muted-foreground">
                              {customer.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 pr-5 text-right">
                        <DropdownMenu align="end" items={rowActions(customer)}>
                          <SmoothButton
                            aria-label={`Actions for ${customer.company}`}
                            className="text-muted-foreground"
                            size="icon-sm"
                            type="button"
                            variant="ghost"
                          >
                            <MoreHorizontal aria-hidden="true" size={16} />
                          </SmoothButton>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t px-5 py-4">
            <p className="font-medium text-sm tabular-nums">
              Page {currentPage} of {totalPages}
            </p>
            {totalPages > 1 ? (
              <Pagination
                onPageChange={setPage}
                page={currentPage}
                totalPages={totalPages}
              />
            ) : null}
          </div>
        ) : null}
      </Card>

      <AddCustomerDialog
        onAdd={addCustomer}
        onOpenChange={setIsAddOpen}
        open={isAddOpen}
        seed={customers.length}
      />
    </ScreenBody>
  );
};

/* -------------------------------------------------------------------------- */

const SortableHeader = ({
  align = "left",
  label,
  onSort,
  sort,
  sortKey,
}: {
  align?: "left" | "right";
  label: string;
  onSort: (key: SortKey) => void;
  sort: { direction: SortDirection; key: SortKey };
  sortKey: SortKey;
}) => {
  const isActive = sort.key === sortKey;
  let Icon = ArrowUpDown;
  if (isActive) {
    Icon = sort.direction === "ascending" ? ArrowUp : ArrowDown;
  }
  return (
    <th
      aria-sort={isActive ? sort.direction : "none"}
      className={cn("px-3 py-2.5", align === "right" && "text-right")}
      scope="col"
    >
      <button
        className={cn(
          "state-transition focus-ring -mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium outline-none hover:text-foreground",
          isActive && "text-foreground",
        )}
        onClick={() => onSort(sortKey)}
        type="button"
      >
        {label}
        <Icon
          aria-hidden="true"
          className={isActive ? undefined : "opacity-50"}
          size={13}
        />
      </button>
    </th>
  );
};

/* -------------------------------------------------------------------------- */

const AddCustomerDialog = ({
  onAdd,
  onOpenChange,
  open,
  seed,
}: {
  onAdd: (customer: Customer) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  seed: number;
}) => {
  const [plan, setPlan] = useState<Plan>("growth");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const company = String(data.get("company") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const face = NEW_CUSTOMER_FACES[seed % NEW_CUSTOMER_FACES.length];
    onAdd({
      avatar: getAvatarUrl(face.avatar),
      company,
      country: "Portugal",
      email,
      id: `new-${Date.now()}`,
      joined: new Date().toISOString().slice(0, 10),
      mrr: 0,
      name,
      plan,
      seats: 1,
      status: "trialing",
    });
    event.currentTarget.reset();
    setPlan("growth");
  };

  return (
    <Dialog
      description="They start on a 14-day trial. Billing begins when it ends."
      footer={
        <>
          <SmoothButton
            onClick={() => onOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancel
          </SmoothButton>
          <SmoothButton form="add-customer" type="submit" variant="candy">
            Add customer
          </SmoothButton>
        </>
      }
      onOpenChange={onOpenChange}
      open={open}
      title="Add customer"
    >
      <form className="grid gap-4" id="add-customer" onSubmit={submit}>
        <Field name="name">
          <FieldLabel>Contact name</FieldLabel>
          <Input autoComplete="name" name="name" required />
        </Field>
        <Field name="email">
          <FieldLabel>Work email</FieldLabel>
          <Input autoComplete="email" name="email" required type="email" />
        </Field>
        <Field name="company">
          <FieldLabel>Company</FieldLabel>
          <Input autoComplete="organization" name="company" required />
        </Field>
        <div className="grid gap-1.5">
          <span className="font-medium text-sm" id="add-customer-plan">
            Plan
          </span>
          <Select
            aria-labelledby="add-customer-plan"
            name="plan"
            onValueChange={(value) => setPlan(value as Plan)}
            options={PLAN_OPTIONS}
            value={plan}
          />
        </div>
      </form>
    </Dialog>
  );
};

export default CustomersScreen;
