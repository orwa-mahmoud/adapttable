/**
 * The published window values, one module away from the entries that ship them.
 *
 * A direct re-export is folded into the adapter, and that entry then imports
 * the window chunk. The shell also loads that chunk on demand, so the folded
 * import keeps the virtualizer in every table's first load. Calling through
 * here leaves a module the table can drop, and both public paths export these
 * same functions.
 */

import type { TableVirtualization } from "@adapttable/core";
import type { KeyedVirtualization } from "@adapttable/core/binding";
import { createElement } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import { type FeatureRender, slotRender } from "../features/providers";
import { KEYED_WINDOW, type KeyedWindowSlotProps } from "../features/slotKeys";
import { KeyedWindow } from "../features/virtualize";
import type { ComposedTableProps } from "../props";
import type { ChromeBodyData } from "./chromeBodyShared";
import {
  useKeyedVirtualization as keyedVirtualization,
  useTableVirtualization as tableVirtualization,
  type UseTableVirtualizationOptions,
} from "./useTableVirtualization";
import { useVirtualChromeBodyData as virtualChromeBodyData } from "./useVirtualChromeBodyData";

export type { UseTableVirtualizationOptions };

/**
 * The keyed window fill: the virtualizer for a kit body's own grouped or keyed
 * entries, and nothing else.
 *
 * @public
 */
export const KEYED_WINDOW_RENDER: FeatureRender<KeyedWindowSlotProps> =
  /* @__PURE__ */ slotRender(KEYED_WINDOW, (slotProps: KeyedWindowSlotProps) =>
    createElement(KeyedWindow, slotProps)
  );

/**
 * Headless window for adapter tables.
 *
 * @param input - Rows, keys and the scroll element.
 * @returns The window the body renders.
 *
 * @public
 */
export function useTableVirtualization<TRow>(
  input: UseTableVirtualizationOptions<TRow>
): TableVirtualization<TRow> {
  return tableVirtualization(input);
}

/**
 * Virtualize an opaque keyed list.
 *
 * @param options - Keys and the scroll element.
 * @returns The window for those keys.
 *
 * @public
 */
export function useKeyedVirtualization(
  options: Parameters<typeof keyedVirtualization>[0]
): KeyedVirtualization {
  return keyedVirtualization(options);
}

/**
 * TanStack-backed chrome body. A plain table does not call it.
 *
 * @param chrome - The table chrome.
 * @param props - The composed table props.
 * @returns The body data the windowed slot renders.
 *
 * @public
 */
export function useVirtualChromeBodyData<TRow>(
  chrome: TableChrome<TRow>,
  props: ComposedTableProps<TRow>
): ChromeBodyData<TRow> {
  return virtualChromeBodyData(chrome, props);
}
