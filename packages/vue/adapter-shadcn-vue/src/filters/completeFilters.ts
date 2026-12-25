import { filtersWith } from "./filtersFeature";
import { FILTER_WIDGETS } from "./widgets";

/** Declarative filters with every widget, on the complete filter engine.
 *
 * @public
 */
export const filters = /* @__PURE__ */ filtersWith(FILTER_WIDGETS);
