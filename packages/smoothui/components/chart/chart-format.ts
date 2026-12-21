"use client";

import * as React from "react";
import { type FormatNumberOptions, formatNumber } from "./format-number";

/** The value of a category or time axis: a date, a number or a label. */
export type ChartXValue = Date | number | string;

/** Formatting props every chart root shares. */
export interface ChartFormatProps {
  /** Formats every value with a function; wins over `valueFormat`. */
  formatValue?: (value: number) => string;
  /** Formats every category with a function; wins over `xFormat`. */
  formatX?: (value: ChartXValue) => string;
  /** BCP 47 locale of every number and date. Defaults to the browser language, `en-US` on the server. */
  locale?: string;
  /** `formatNumber` options for values. Axis ticks use the compact form. */
  valueFormat?: FormatNumberOptions;
  /** `Intl.DateTimeFormat` options for date categories. Defaults to day and short month. */
  xFormat?: Intl.DateTimeFormatOptions;
}

export interface ChartFormatters {
  locale: string;
  /** A value in compact form, for axis ticks. */
  tick: (value: number) => string;
  /** A value in full, for tooltips, labels and announcements. */
  value: (value: number) => string;
  /** A category or date, as the x axis and the tooltip write it. */
  x: (value: ChartXValue) => string;
  /** A date with the year, for the tooltip heading and announcements. */
  xLong: (value: ChartXValue) => string;
}

const DEFAULT_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
};
const LONG_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

/** Compact notation starts abbreviating at a thousand. */
const COMPACT_FROM = 1000;

function asDate(value: ChartXValue): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
}

/** Plain formatters for a locale; `useChartFormat` is the hook form that resolves the locale. */
export function createChartFormatters(
  locale: string,
  props: ChartFormatProps = {},
): ChartFormatters {
  const { valueFormat, formatValue, xFormat, formatX } = props;
  const value =
    formatValue ?? ((n: number) => formatNumber(n, valueFormat, locale));
  const tick =
    formatValue ??
    ((n: number) =>
      formatNumber(
        n,
        {
          maximumFractionDigits: 1,
          ...valueFormat,
          // Ticks are round numbers, so two compact decimals only show when a
          // narrow range needs them: 47.5K and 48K instead of 48K twice.
          ...(Math.abs(n) >= COMPACT_FROM
            ? { maximumFractionDigits: 2, minimumFractionDigits: 0 }
            : null),
          compact: true,
        },
        locale,
      ));
  const dateShort = new Intl.DateTimeFormat(locale, xFormat ?? DEFAULT_DATE);
  const dateLong = new Intl.DateTimeFormat(locale, xFormat ?? LONG_DATE);
  const x =
    formatX ??
    ((v: ChartXValue) => {
      const date = asDate(v);
      if (date) {
        return dateShort.format(date);
      }
      if (typeof v === "number") {
        return formatNumber(v, {}, locale);
      }
      return String(v);
    });
  const xLong =
    formatX ??
    ((v: ChartXValue) => {
      const date = asDate(v);
      if (date) {
        return dateLong.format(date);
      }
      return x(v);
    });
  return { locale, tick, value, x, xLong };
}

const SERVER_LOCALE = "en-US";
const subscribeLocale = (onChange: () => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
};
const browserLocale = () =>
  typeof navigator === "undefined"
    ? SERVER_LOCALE
    : (navigator.language ?? SERVER_LOCALE);
const serverLocale = () => SERVER_LOCALE;

/**
 * The locale charts format with: `locale` when given, else the browser language. The server and the first client
 * render use `en-US`, so hydration matches; the browser language takes over right after.
 */
export function useChartLocale(locale?: string): string {
  const detected = React.useSyncExternalStore(
    subscribeLocale,
    browserLocale,
    serverLocale,
  );
  return locale ?? detected;
}

/** Formatters for `locale` (or the browser language) and the root's format props. */
export function useChartFormat(props: ChartFormatProps = {}): ChartFormatters {
  const { valueFormat, formatValue, xFormat, formatX } = props;
  const locale = useChartLocale(props.locale);
  const valueKey = JSON.stringify(valueFormat ?? null);
  const xKey = JSON.stringify(xFormat ?? null);
  return React.useMemo(
    () =>
      createChartFormatters(locale, {
        formatValue,
        formatX,
        valueFormat: valueKey === "null" ? undefined : JSON.parse(valueKey),
        xFormat: xKey === "null" ? undefined : JSON.parse(xKey),
      }),
    [locale, valueKey, xKey, formatValue, formatX],
  );
}
