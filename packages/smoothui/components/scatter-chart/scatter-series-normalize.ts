import {
  chartRoleOf,
  flattenChartChildren,
} from "@repo/smoothui/components/chart";
import * as React from "react";

const CANDLE_DEFAULTS = {
  closeKey: "close",
  highKey: "high",
  lowKey: "low",
  openKey: "open",
} as const;

/**
 * Fills in, before the chart root reads its children, the props a series leaves to its defaults but the root needs to
 * see: a candlestick's four price keys and its series key, and the series role of a scatter or bar that only set
 * `fill`. Children come back flattened through fragments, each with a key.
 */
export function normalizeScatterFamilyChildren(
  children: React.ReactNode,
  options: { candleName?: string } = {},
): React.ReactElement[] {
  return flattenChartChildren(children).map((element, i) => {
    const role = chartRoleOf(element);
    const props = element.props as Record<string, unknown>;
    const patch: Record<string, unknown> = {
      key: element.key ?? `chart-child-${i}`,
    };
    if (role?.series === "candlestick") {
      for (const [prop, fallback] of Object.entries(CANDLE_DEFAULTS)) {
        if (typeof props[prop] !== "string") {
          patch[prop] = fallback;
        }
      }
      if (typeof props.dataKey !== "string") {
        patch.dataKey =
          (patch.closeKey as string | undefined) ?? props.closeKey;
      }
      if (typeof props.name !== "string" && options.candleName) {
        patch.name = options.candleName;
      }
    }
    if (
      (role?.series === "scatter" || role?.series === "bar") &&
      props.color === undefined &&
      props.fill !== undefined
    ) {
      patch.color = props.fill;
    }
    return React.cloneElement(element, patch);
  });
}
