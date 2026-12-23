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
