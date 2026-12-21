import { describe, expect, it } from "vitest";
import {
  ACTIVITY,
  AUTH_SCREENS,
  CUSTOMERS,
  formatAgo,
  formatCurrency,
  formatDate,
  formatKpi,
  formatMonth,
  formatNumber,
  formatPercent,
  isAuthScreen,
  KPIS,
  REVENUE_SERIES,
  TEAM,
} from "../dashboard-data";

describe("dashboard-data screens", () => {
  it("tells auth screens from app screens", () => {
    for (const authScreen of AUTH_SCREENS) {
      expect(isAuthScreen(authScreen)).toBe(true);
    }
    expect(isAuthScreen("overview")).toBe(false);
    expect(isAuthScreen("customers")).toBe(false);
    expect(isAuthScreen("profile")).toBe(false);
    expect(isAuthScreen("settings")).toBe(false);
  });
});

describe("dashboard-data formatters", () => {
  it("formats currency with and without cents", () => {
    expect(formatCurrency(48_290)).toBe("$48,290");
    expect(formatCurrency(37.6, true)).toBe("$37.60");
    expect(formatCurrency(0)).toBe("$0");
  });

  it("formats integers and percentages", () => {
    expect(formatNumber(1284)).toBe("1,284");
    expect(formatPercent(0.019)).toBe("1.9%");
    expect(formatPercent(0.38)).toBe("38.0%");
  });

  it("formats ISO dates in UTC", () => {
    expect(formatDate("2024-03-14")).toBe("Mar 14, 2024");
    expect(formatMonth("2025-11-02")).toBe("Nov 2025");
  });

  it("formats every KPI by its kind", () => {
    const [mrr, customers, churn, arpa] = KPIS;
    expect(formatKpi(mrr)).toBe("$48,290");
    expect(formatKpi(customers)).toBe("1,284");
    expect(formatKpi(churn)).toBe("1.9%");
    // A fractional currency keeps its cents.
    expect(formatKpi(arpa)).toBe("$37.60");
  });

  it("formats relative time in minutes, then hours", () => {
    expect(formatAgo(4)).toBe("4 min ago");
    expect(formatAgo(59)).toBe("59 min ago");
    expect(formatAgo(60)).toBe("1 h ago");
    expect(formatAgo(188)).toBe("3 h ago");
  });
});

describe("dashboard-data generators", () => {
  it("builds one series per range, each ending on today's MRR", () => {
    expect(REVENUE_SERIES.map((series) => series.id)).toEqual([
      "12m",
      "30d",
      "7d",
      "24h",
    ]);
    for (const series of REVENUE_SERIES) {
      expect(series.points.at(-1)?.value).toBe(48_290);
      const first = series.points[0].value;
      expect(series.change).toBeCloseTo(48_290 / first - 1, 10);
      for (const point of series.points) {
        expect(Number.isFinite(point.value)).toBe(true);
        expect(point.label.length).toBeGreaterThan(0);
      }
    }
  });

  it("labels each range with the right number of points", () => {
    const byId = Object.fromEntries(
      REVENUE_SERIES.map((series) => [series.id, series]),
    );
    expect(byId["12m"].points).toHaveLength(12);
    expect(byId["30d"].points).toHaveLength(30);
    expect(byId["30d"].points[0].label).toBe("Nov 20");
    expect(byId["30d"].points[11].label).toBe("Dec 1");
    expect(byId["7d"].points.map((point) => point.label)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(byId["24h"].points[0].label).toBe("00:00");
    expect(byId["24h"].points[23].label).toBe("23:00");
  });

  it("is deterministic across imports", async () => {
    const again = await import("../dashboard-data");
    expect(again.REVENUE_SERIES).toEqual(REVENUE_SERIES);
  });

  it("bills nothing for canceled customers and seats times price otherwise", () => {
    expect(CUSTOMERS).toHaveLength(15);
    for (const customer of CUSTOMERS) {
      if (customer.status === "canceled") {
        expect(customer.mrr).toBe(0);
      } else {
        expect(customer.mrr).toBeGreaterThan(0);
        expect(customer.mrr % customer.seats).toBe(0);
      }
    }
    expect(new Set(CUSTOMERS.map((customer) => customer.id)).size).toBe(15);
  });

  it("builds the activity feed from real customers", () => {
    const companies = new Set(CUSTOMERS.map((customer) => customer.company));
    for (const item of ACTIVITY) {
      expect(
        [...companies].some((company) => item.detail.includes(company)),
      ).toBe(true);
    }
  });

  it("lists the viewer once as the team owner", () => {
    const owners = TEAM.filter((member) => member.role === "owner");
    expect(owners).toHaveLength(1);
    expect(new Set(TEAM.map((member) => member.id)).size).toBe(TEAM.length);
  });
});
