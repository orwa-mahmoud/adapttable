// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Tree rows — `@adapttable/ngx-bootstrap/tree`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import {
  slotRender,
  TREE_CELL,
  TREE_TOGGLE,
} from "@adapttable/angular/adapter";
import {
  tree as bindingTree,
  type TreeFeatureOptions,
} from "@adapttable/angular/features";
import { AdaptTreeCell, AdaptTreeToggle } from "@adapttable/ngx-bootstrap";

export type { TreeFeatureOptions } from "@adapttable/angular/features";

/**
 * Render rows as an expandable tree, with a native chevron in the tree
 * column on desktop and at the head of each card on phones.
 *
 * ```ts
 * features: [tree({ getChildren: (row) => row.reports })]
 * ```
 *
 * @param options - Where the hierarchy comes from, which column carries the
 *   chevron, lazy children and the open state.
 * @returns The feature.
 *
 * @public
 */
export function tree<TRow>(
  options: TreeFeatureOptions<TRow> = {}
): AdaptTableFeature {
  return extendFeature(bindingTree(options), [
    slotRender(TREE_CELL, () => AdaptTreeCell),
    slotRender(TREE_TOGGLE, () => AdaptTreeToggle),
  ]);
}
