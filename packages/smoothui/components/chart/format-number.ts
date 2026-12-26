"use client";

import * as React from "react";
import { useChartLocale } from "./chart-format";

// The bundler replaces NODE_ENV; browser-only consumers need no Node types.
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();
/** Logs a development warning once per key. */
function warnOnceInDevelopment(key: string, message: string): void {
  if (process.env.NODE_ENV === "production" || warned.has(key)) {
    return;
  }
  warned.add(key);
  console.warn(message);
}

/**
 * Display formatting for chart figures: one place where ticks, tooltips, legends and announcements turn a number into
 * text. It is built on `Intl.NumberFormat`.
 */

export type FormatNumberStyle =
  | "number"
  | "currency"
  | "percent"
  | "duration"
  | "bytes";

export interface FormatNumberOptions {
  /** Short notation: 4.1K, 10M. Use it on axes and in dense tables; keep the full figure in cards. */
  compact?: boolean;
  /** ISO 4217 code ("EUR", "USD"). Required when `style` is `currency`. */
  currency?: string;
  /** Most decimals shown. Defaults: number 2, percent 1, duration and bytes 1, currency the currency's own. */
  maximumFractionDigits?: number;
  /** Fewest decimals shown. Lowered to `maximumFractionDigits` when that is smaller. */
  minimumFractionDigits?: number;
  /** `always` writes "+" on positive values. Defaults to `auto`: only "−" on negative ones. */
  signDisplay?: "auto" | "always" | "exceptZero" | "never";
  /**
   * What the number is. Defaults to `number`.
   *
   * `percent` takes percentage points, not a fraction: pass `12.5` to show "12.5%". This is the opposite of
   * `Intl.NumberFormat`'s `percent`, which multiplies by 100. A ratio such as `27 / 585` must be multiplied by
   * 100 first (`(27 / 585) * 100` shows "4.6%"); passed as is it shows "0%".
   */
  style?: FormatNumberStyle;
  /**
   * `number`: a literal suffix such as "users" or "req/s", written after a no-break space.
   * `duration`: the unit of the value you pass (`millisecond`, `second`, `minute`, `hour` or `day`; default `second`);
   * the text scales itself to the unit that reads best ("1.5 h", not "5400 s").
   * Ignored by the other styles.
   */
  unit?: string;
}

export interface FormatNumberPart {
  type: string;
  value: string;
}

const NARROW_NO_BREAK_SPACE = " ";
const MINUS = "−";

const DURATION_STEPS = [
  { seconds: 0.001, unit: "millisecond" },
  { seconds: 1, unit: "second" },
  { seconds: 60, unit: "minute" },
  { seconds: 3600, unit: "hour" },
  { seconds: 86_400, unit: "day" },
] as const;

const BYTE_STEPS = [
  "byte",
  "kilobyte",
  "megabyte",
  "gigabyte",
  "terabyte",
  "petabyte",
] as const;

function secondsPerUnit(unit: string | undefined): number {
  return DURATION_STEPS.find((step) => step.unit === unit)?.seconds ?? 1;
}

function pickDuration(
  value: number,
  unit: string | undefined,
): { unit: string; amount: number } {
  const seconds = value * secondsPerUnit(unit);
  const magnitude = Math.abs(seconds);
  let chosen: (typeof DURATION_STEPS)[number] = DURATION_STEPS[0];
  for (const step of DURATION_STEPS) {
    if (magnitude >= step.seconds) {
      chosen = step;
    }
  }
  // Zero stays in the unit the value came in, so "0 s" is not rewritten as "0 ms".
  if (magnitude === 0) {
    chosen =
      DURATION_STEPS.find((step) => step.unit === unit) ?? DURATION_STEPS[1];
  }
  return { amount: seconds / chosen.seconds, unit: chosen.unit };
}

function pickBytes(value: number): { unit: string; amount: number } {
  let index = 0;
  let amount = Math.abs(value);
  while (amount >= 1000 && index < BYTE_STEPS.length - 1) {
    amount /= 1000;
    index += 1;
  }
  return { amount: value < 0 ? -amount : amount, unit: BYTE_STEPS[index] };
}

/** Fraction digits Intl would use by default for this currency in this locale. */
function defaultCurrencyDigits(
  locale: string,
  currency: string,
): { min: number; max: number } {
  const resolved = new Intl.NumberFormat(locale, {
    currency,
    style: "currency",
  }).resolvedOptions();
  return {
    max: resolved.maximumFractionDigits ?? 2,
    min: resolved.minimumFractionDigits ?? 2,
  };
}

function fractionOptions(
  options: FormatNumberOptions,
  defaults: { min: number; max: number },
): { minimumFractionDigits: number; maximumFractionDigits: number } {
  const max =
    options.maximumFractionDigits ??
    Math.max(defaults.max, options.minimumFractionDigits ?? 0);
  const min = Math.min(options.minimumFractionDigits ?? defaults.min, max);
  return { maximumFractionDigits: max, minimumFractionDigits: min };
}

/**
 * The parts of a formatted figure, as `Intl.NumberFormat#formatToParts` returns them, with a real minus sign
 * and the thousands grouping always on: es-ES leaves four-digit numbers ungrouped by default, and a column that
 * mixes "12.400" and "8212" reads as a bug. A caller that wants to dim the decimals or the unit maps over the
 * parts (`decimal`, `fraction`, `unit`, `literal`).
 */
export function formatNumberParts(
  value: number,
  options: FormatNumberOptions = {},
  locale = "en-US",
): FormatNumberPart[] {
  const style = options.style ?? "number";
  const common: Intl.NumberFormatOptions = {
    // "always" is newer than the lib typings: es-ES leaves four-digit numbers ungrouped by default.
    ...({ useGrouping: "always" } as unknown as Intl.NumberFormatOptions),
    signDisplay: options.signDisplay ?? "auto",
    ...(options.compact
      ? { compactDisplay: "short", notation: "compact" }
      : null),
  };
  let amount = value;
  let intl: Intl.NumberFormatOptions;
  let suffix: string | undefined;

  if (style === "currency") {
    if (options.currency) {
      intl = {
        ...common,
        currency: options.currency,
        style: "currency",
        ...fractionOptions(
          options,
          defaultCurrencyDigits(locale, options.currency),
        ),
      };
      if (options.compact && options.maximumFractionDigits === undefined) {
        intl = { ...intl, maximumFractionDigits: 1, minimumFractionDigits: 0 };
      }
    } else {
      warnOnceInDevelopment(
        "format-number-currency",
        'formatNumber: style "currency" needs a `currency` code such as "EUR"; the value is shown as a plain number.',
      );
      intl = { ...common, ...fractionOptions(options, { max: 2, min: 0 }) };
    }
  } else if (style === "percent") {
    intl = {
      ...common,
      style: "unit",
      unit: "percent",
      ...fractionOptions(options, { max: 1, min: 0 }),
    };
  } else if (style === "duration" || style === "bytes") {
    const scaled =
      style === "duration"
        ? pickDuration(value, options.unit)
        : pickBytes(value);
    ({ amount } = scaled);
    intl = {
      ...common,
      style: "unit",
      unit: scaled.unit,
      unitDisplay: "short",
      ...fractionOptions(options, { max: 1, min: 0 }),
    };
  } else {
    suffix = options.unit;
    intl = {
      ...common,
      ...fractionOptions(options, { max: options.compact ? 1 : 2, min: 0 }),
    };
  }

  const parts: FormatNumberPart[] = new Intl.NumberFormat(locale, intl)
    .formatToParts(amount)
    .map((part) =>
      part.type === "minusSign"
        ? { type: "minusSign", value: MINUS }
        : { type: part.type, value: part.value },
    );
  if (suffix) {
    parts.push(
      { type: "literal", value: NARROW_NO_BREAK_SPACE },
      { type: "unit", value: suffix },
    );
  }
  return parts;
}

/**
 * A figure as plain text: `formatNumber(1234.5, { style: "currency", currency: "EUR" }, "es-ES")` is "1.234,50 €".
 * Percentages are in points: `formatNumber(12.5, { style: "percent" })` is "12.5%", and a fraction such as `0.125`
 * must be multiplied by 100 first.
 */
export function formatNumber(
  value: number,
  options: FormatNumberOptions = {},
  locale = "en-US",
): string {
  return formatNumberParts(value, options, locale)
    .map((part) => part.value)
    .join("");
}

/**
 * A formatter in `locale` (or the browser language). Pass the options every figure of a table or chart shares
 * as `defaults`; each call can override them.
 *
 * ```tsx
 * const money = useFormatNumber({ style: "currency", currency: "EUR", maximumFractionDigits: 0 });
 * money(12400); // "12.400 €" in es-ES, "€12,400" in en-US
 * ```
 */
export function useFormatNumber(
  defaults?: FormatNumberOptions,
  localeProp?: string,
): (value: number, options?: FormatNumberOptions) => string {
  const locale = useChartLocale(localeProp);
  const key = JSON.stringify(defaults ?? null);
  return React.useMemo(() => {
    const base: FormatNumberOptions = key === "null" ? {} : JSON.parse(key);
    return (value: number, options?: FormatNumberOptions) =>
      formatNumber(value, { ...base, ...options }, locale);
  }, [key, locale]);
}
