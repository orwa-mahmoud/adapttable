/**
 * The rows a table draws while its row window is still loading.
 *
 * A module of its own, so a table can draw a first screenful without the rest
 * of the window arithmetic.
 */

import type { KeyedVirtualization } from "./virtualTableModel";

/**
 * The viewport height, in pixels, a first screenful is sized for when nothing
 * has been measured.
 *
 * @public
 */
export const FIRST_WINDOW_VIEWPORT_PX = 800;

/**
 * The first entries a viewport of this height shows, plus the overscan, with
 * the rest of the list as one spacer below them.
 *
 * @param input - How many entries the list has, the estimated size of each,
 *   the entries drawn past the viewport, and the viewport's height.
 *
 * @public
 */
export function firstWindow(input: {
  readonly count: number;
  readonly estimate: (index: number) => number;
  readonly overscan: number;
  readonly viewport?: number;
}): KeyedVirtualization {
  const { count, estimate, overscan } = input;
  const viewport = input.viewport ?? FIRST_WINDOW_VIEWPORT_PX;
  const indices: number[] = [];
  let height = 0;
  while (indices.length < count && height < viewport) {
    height += estimate(indices.length);
    indices.push(indices.length);
  }
  for (let extra = 0; extra < overscan && indices.length < count; extra++)
    indices.push(indices.length);
  let paddingBottom = 0;
  for (let index = indices.length; index < count; index++)
    paddingBottom += estimate(index);
  return { enabled: true, indices, paddingTop: 0, paddingBottom };
}

/**
 * The space one drawn row or card takes, averaged over those on the page, for
 * a window that takes over a list already drawn. The gap between two of them
 * counts as part of the first.
 *
 * @param root - The table's root element.
 * @param part - Which items the body draws.
 * @returns The size in pixels, or `undefined` with fewer than two items or no
 *   layout to read.
 *
 * @public
 */
export function drawnItemSize(
  root: Element | null,
  part: "row" | "card"
): number | undefined {
  const first = root?.querySelector(
    `[data-row-id][data-adapttable-part="${part}"]`
  );
  // Siblings only: an open detail panel may hold a table of its own.
  const items = Array.from(first?.parentElement?.children ?? []).filter(
    (item) => item.getAttribute("data-adapttable-part") === part
  );
  const last = items.at(-1);
  if (!first || !last || items.length < 2) return undefined;
  const size =
    (last.getBoundingClientRect().top - first.getBoundingClientRect().top) /
    (items.length - 1);
  return size > 0 ? size : undefined;
}
