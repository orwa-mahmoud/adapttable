/**
 * The features that own the column layout, each over the layout render it is
 * handed. The public factories hand them the binding's; a kit whose own table
 * places pinned columns hands them `NATIVE_PINS_LAYOUT_RENDER`.
 */
import {
  type ColumnMenuOptions,
  coreCollapsibleColumnGroups,
  coreColumnMenu,
  coreContextMenu,
  coreFeature,
  coreFitColumns,
  coreResizableColumns,
  coreSavedViews,
} from "@adapttable/core/binding";

import type { ContextMenuOptions } from "../actions/useTableContextMenu";
import { COLUMN_GROUP_HEADER_RENDER } from "../kit/columnGroupHeader";
import type { UseSavedViewsOptions } from "../url/useSavedViews";
import type { ColumnLayoutRender } from "./column-layout-live";
import { CONTEXT_MENU_REGION_RENDER } from "./contextMenuRegion";
import { MemoryView } from "./queryStringView";
import type { StaticTableFeature, TableFeature } from "./tableFeature";
import { COLUMN_MENU_ENTRY, SAVED_VIEWS_ENTRY } from "./toolbarRegions";

/** `columnLayout()` over a layout render. @public */
export function columnLayoutOver(
  layout: ColumnLayoutRender
): StaticTableFeature {
  return { ...coreFeature("column-layout"), renders: [layout] };
}

/** `columnMenu()` over a layout render. @public */
export function columnMenuOver(
  layout: ColumnLayoutRender,
  options?: ColumnMenuOptions
): StaticTableFeature {
  return { ...coreColumnMenu(options), renders: [layout, COLUMN_MENU_ENTRY] };
}

/** `resizableColumns()` over a layout render. @public */
export function resizableColumnsOver(
  layout: ColumnLayoutRender
): StaticTableFeature {
  return { ...coreResizableColumns(), renders: [layout] };
}

/** `fitColumns()` over a layout render. @public */
export function fitColumnsOver(layout: ColumnLayoutRender): StaticTableFeature {
  return { ...coreFitColumns(), renders: [layout] };
}

/** `collapsibleColumnGroups()` over a layout render. @public */
export function collapsibleColumnGroupsOver(
  layout: ColumnLayoutRender
): StaticTableFeature {
  return {
    ...coreCollapsibleColumnGroups(),
    renders: [layout, COLUMN_GROUP_HEADER_RENDER],
  };
}

/** `contextMenu()` over a layout render. @public */
export function contextMenuOver<TRow>(
  layout: ColumnLayoutRender,
  options: boolean | ContextMenuOptions<TRow>
): TableFeature<TRow> {
  return {
    ...coreContextMenu(options),
    renders: [layout, CONTEXT_MENU_REGION_RENDER],
  };
}

/**
 * `savedViews()` over a layout render. A view is the whole table state,
 * columns included, so this feature owns the layout a restored view lands in.
 *
 * @public
 */
export function savedViewsOver(
  layout: ColumnLayoutRender,
  options: UseSavedViewsOptions
): StaticTableFeature {
  return {
    ...coreSavedViews(options),
    renders: [layout, SAVED_VIEWS_ENTRY],
    // A view is captured from a query string. Without `urlState()` the table
    // keeps one in memory, so the address is never touched.
    viewProvider: { Provider: MemoryView },
  };
}
