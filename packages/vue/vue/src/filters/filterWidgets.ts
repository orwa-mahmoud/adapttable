import type { FilterDef, FilterTypeRegistry } from "@adapttable/core";
import { filterWidgetFor, type FilterWidgetOf } from "@adapttable/core/binding";
import type { Component } from "vue";

import type { TableFeature } from "../features/tableFeature";
import type { FiltersOptions } from "../filters";

/**
 * One kit's field for one or more built-in widget kinds, composed into a
 * filters feature with that kit's `filtersWith`.
 *
 * @public
 */
export type FilterWidget = FilterWidgetOf<Component>;

/**
 * A kit's filters factory: definitions and panel options in, a feature out.
 *
 * @public
 */
export type AdapterFiltersFeature = <TRow>(
  defs?: readonly FilterDef<TRow>[],
  options?: FiltersOptions
) => TableFeature<TRow>;

/** Draws nothing. A filter type missing from the registry has no widget kind. */
const blankFilterField: Component = {
  name: "BlankFilterField",
  render: () => null,
};

/**
 * The component a filters panel draws for this definition.
 *
 * A type the registry does not know draws nothing: the field is absent and
 * no chip is shown for it. A known kind with no composed widget still throws,
 * naming the filter and the widget to add.
 *
 * @throws When the definition's kind has no widget among `widgets`.
 *
 * @public
 */
export function filterWidgetComponent(
  def: Pick<FilterDef, "key" | "type">,
  registry: FilterTypeRegistry,
  widgets: readonly FilterWidget[]
): Component {
  return filterWidgetFor(def, registry, widgets) ?? blankFilterField;
}
