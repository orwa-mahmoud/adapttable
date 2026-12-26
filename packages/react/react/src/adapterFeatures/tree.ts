import { createElement } from "react";

import { extendFeature, slotRender } from "../features/providers";
import { TREE_CELL, TREE_TOGGLE } from "../features/slotKeys";
import type { RowTypedFactory, TableFeature } from "../features/tableFeature";
import { tree as coreTree, type TreeFeatureOptions } from "../features/tree";
import type { TreeCellProps } from "../tree/TreeCell";
import type { TreeToggleProps } from "../tree/TreeToggle";
import type { AdapterFeatureComponent } from "./component";

/**
 * Kit renderers for tree rows.
 *
 * @public
 */
export interface AdapterTreeComponents {
  /** The tree column's cell: indent, chevron and content. */
  readonly TreeCell: AdapterFeatureComponent<TreeCellProps<unknown>>;
  /** The expand and collapse chevron. */
  readonly TreeToggle: AdapterFeatureComponent<TreeToggleProps<unknown>>;
}

/**
 * The tree factory after a kit supplies its chevron.
 *
 * @public
 */
export type AdapterTreeFeature = RowTypedFactory<
  <TRow>(options?: TreeFeatureOptions<TRow>) => TableFeature<TRow>
>;

/**
 * Tree rows drawn with a kit's own chevron.
 *
 * @param components - The kit's tree cell and toggle.
 * @returns The kit's `tree`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterTreeFeature(
  components: AdapterTreeComponents
): AdapterTreeFeature {
  const renders = [
    slotRender(TREE_CELL, (props) => createElement(components.TreeCell, props)),
    slotRender(TREE_TOGGLE, (props) =>
      createElement(components.TreeToggle, props)
    ),
  ];
  const tree = <TRow>(options?: TreeFeatureOptions<TRow>) =>
    extendFeature(coreTree<TRow>(options), renders);
  return tree as AdapterTreeFeature;
}
