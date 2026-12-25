import {
  type AdaptTableFeature,
  type DataTable,
  featureOptionsOf,
  type TreeDrawing,
  treeModel,
} from "@adapttable/angular";
import type { TableSource, TreeEntry } from "@adapttable/core";
import type { TreeExpansionState } from "@adapttable/core/binding";
import type { Injector, Signal } from "@angular/core";

/**
 * The live tree while `tree()` is composed.
 *
 * @public
 */
export interface TableTree<TRow> {
  /** The walked hierarchy the reader sees, in render order. */
  readonly entries: readonly TreeEntry<TRow>[];
  /** Every loaded node open — what an export of the whole tree walks. */
  readonly allEntries: readonly TreeEntry<TRow>[];
  /** Which nodes are open; `toggle` fetches a node's children as it opens. */
  readonly expansion: TreeExpansionState;
  /** Nodes fetching their children. */
  readonly loadingIds: ReadonlySet<string>;
  /** Nodes whose last fetch failed. */
  readonly failedIds: ReadonlySet<string>;
  /** The column that carries the chevron. */
  readonly columnKey: string | undefined;
  /** Draws the treegrid's semantics and the tree column's cell. */
  readonly drawing: TreeDrawing;
}

/**
 * Options for {@link injectTree}.
 *
 * @public
 */
export interface TreeOptions<TRow> {
  /** The headless table: its shown columns and row identity. */
  readonly table: Pick<DataTable<TRow>, "columns" | "rowKey">;
  /** The live source. */
  readonly source: Signal<TableSource<TRow>>;
  /** The composed features; the tree arms on `tree`. */
  readonly features: readonly AdaptTableFeature[];
  /** The injector to run in. */
  readonly injector?: Injector;
}

/**
 * The live tree while `tree()` is composed, `undefined` when it is not. The
 * signal holds `undefined` while the rows are not tree-shaped — neither
 * `getChildren` nor `getParentId` given.
 *
 * @param options - See {@link TreeOptions}.
 * @returns The model as a signal, or `undefined` when the tree is not composed.
 *
 * @public
 */
export function injectTree<TRow>(
  options: TreeOptions<TRow>
): Signal<TableTree<TRow> | undefined> | undefined {
  return treeModel(options, featureOptionsOf(options.features), injectTree);
}
