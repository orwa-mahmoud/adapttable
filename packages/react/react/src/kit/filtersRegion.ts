/** The place `filters()` fills in the toolbar: the button that opens them. */
import {
  type FeatureSlotKey,
  FILTERS_CONTROL as NEUTRAL_FILTERS_CONTROL,
} from "@adapttable/core/binding";

import type { KitToolbarProps } from "./tableComposition";

/**
 * What the filters button and its popover read: the toolbar's own state.
 *
 * @public
 */
export type FiltersControlProps = Pick<
  KitToolbarProps<unknown>,
  | "hasFilters"
  | "filtersMode"
  | "filtersOpen"
  | "filters"
  | "onClearFilters"
  | "onCloseFilters"
  | "onToggleFilters"
  | "onFiltersTriggerPointerDown"
  | "dir"
> & {
  /** Resolved labels. */
  readonly labels: KitToolbarProps<unknown>["table"]["labels"];
};

/**
 * The filters button and its popover. Without a feature that fills it the
 * toolbar has neither.
 *
 * @public
 */
export const FILTERS_CONTROL: FeatureSlotKey<FiltersControlProps> =
  NEUTRAL_FILTERS_CONTROL;
