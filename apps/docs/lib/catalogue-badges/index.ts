import { isRecent } from "../catalogue-dates";
import { COMPONENT_RENAMES } from "../legacy-registry";
import baseline from "./baseline.json";
import { createCatalogueBadges } from "./model";
import updates from "./updates.json";

export const componentChange = createCatalogueBadges(
  baseline,
  updates,
  COMPONENT_RENAMES,
  (slug) => isRecent(`components/${slug}`),
);
