/**
 * The live tree a table renders, built by the code `tree()` brings. The
 * feature carries this function, so a table without a tree never loads it.
 */
import {
  type TableSource,
  treeColumnKey,
  type TreeEntry,
} from "@adapttable/core";
import {
  hasLoadedChildren,
  type TreeExpansionState,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import type { DataTable } from "../dataTable";
import { type AdaptTableFeature, featureImplementation } from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import type { MaybeSignalOptional } from "../store";
import { TREE_DRAWING, type TreeDrawing } from "./treeDrawing";

type LiveTree<TRow> = ReturnType<
  NonNullable<ReturnType<typeof treeModel<TRow>>>
>;

/** The `tree` feature's options, read from the composed feature list. */
interface DeclaredTree<TRow> {
  readonly getChildren?: (row: TRow) => readonly TRow[] | undefined;
  readonly getParentId?: (row: TRow) => string | null | undefined;
  readonly hasChildren?: (row: TRow) => boolean;
  readonly treeColumn?: string;
  readonly onLoadChildren?: (row: TRow) => void | Promise<void>;
  readonly expandedIds?: MaybeSignalOptional<readonly string[]>;
  readonly defaultExpandedIds?: readonly string[];
  readonly onExpandedIdsChange?: (ids: string[]) => void;
}

/**
 * Runs a tree implementation over a table. The `tree` feature files it.
 *
 * @param options - The table, its source and the composed features.
 * @param declaredOptions - The composed options the tree reads.
 * @param caller - The function an error outside an injection context names.
 * @returns The model as a signal, or `undefined` when the tree is not composed.
 *
 * @public
 */
export function treeModel<TRow>(
  options: {
    readonly table: Pick<DataTable<TRow>, "columns" | "rowKey">;
    readonly source: Signal<TableSource<TRow>>;
    readonly features: readonly AdaptTableFeature[];
    readonly injector?: Injector;
  },
  declaredOptions: Readonly<Record<string, unknown>>,
  caller: (...inputs: never[]) => unknown = treeModel
):
  | Signal<
      | {
          readonly entries: readonly TreeEntry<TRow>[];
          readonly allEntries: readonly TreeEntry<TRow>[];
          readonly expansion: TreeExpansionState;
          readonly loadingIds: ReadonlySet<string>;
          readonly failedIds: ReadonlySet<string>;
          readonly columnKey: string | undefined;
          readonly drawing: TreeDrawing;
        }
      | undefined
    >
  | undefined {
  const { features, table, source } = options;
  const declared = declaredOptions as DeclaredTree<TRow>;
  const code = featureImplementation(features, FEATURE_IMPLEMENTATIONS.tree);
  if (!code || !features.some((feature) => feature.id === "tree")) {
    return undefined;
  }
  if (!options.injector) assertInInjectionContext(caller);
  const injector = options.injector ?? inject(Injector);
  const { getChildren, getParentId, hasChildren } = declared;
  const rowKey = (row: TRow): string => table.rowKey(row);

  const expansion = code.expansion({
    expandedIds: declared.expandedIds,
    defaultExpandedIds: declared.defaultExpandedIds,
    onExpandedIdsChange: declared.onExpandedIdsChange,
    injector,
  });
  const lazy = code.lazyChildren<TRow>({
    onLoadChildren: declared.onLoadChildren,
    hasLoadedChildren: (row) =>
      hasLoadedChildren(row, untracked(source).rows, {
        getChildren,
        getParentId,
        rowKey,
      }),
    getRowId: rowKey,
    // A node whose children failed to arrive closes, so the next click is a
    // retry rather than a close followed by an open.
    onLoadFailed: (_row, id) => {
      code.closeFailed(untracked(expansion), id);
    },
    injector,
  });
  if (getChildren === undefined && getParentId === undefined) {
    return computed(() => undefined);
  }

  const rows = computed(() => source().rows);
  const entries = computed(() =>
    code.entries({
      rows: rows(),
      getRowId: rowKey,
      expandedIds: expansion().expandedIds,
      loadingIds: lazy().loadingIds,
      getChildren,
      getParentId,
      hasChildren,
    })
  );
  const allEntries = computed(() =>
    code.entries({
      rows: rows(),
      getRowId: rowKey,
      expandedIds: code.exportExpandedIds(entries()),
      getChildren,
      getParentId,
      hasChildren,
    })
  );
  const columnKey = computed(() =>
    treeColumnKey(table.columns(), declared.treeColumn)
  );
  return computed((): LiveTree<TRow> => {
    const open = expansion();
    const { loadingIds, failedIds, loadIfNeeded } = lazy();
    return {
      entries: entries(),
      allEntries: allEntries(),
      expansion: {
        ...open,
        toggle: (id) => {
          code.toggle(untracked(entries), id, {
            loadIfNeeded,
            toggle: open.toggle,
          });
        },
      },
      loadingIds,
      failedIds,
      columnKey: columnKey(),
      drawing: TREE_DRAWING,
    };
  });
}
