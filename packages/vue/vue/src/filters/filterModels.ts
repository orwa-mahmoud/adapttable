/** Vue lifecycle over the neutral filter widgets. No control renders here. */
import {
  type ChecklistSource,
  defaultFilterRegistry,
  type FilterDef,
  type FilterFormSource,
  type FilterOption,
  type FilterTypeRegistry,
  listFilterValues,
  type QueryFilterGroup,
  type TableSource,
  type TextFieldWidget,
  type TextOp,
} from "@adapttable/core";
import {
  CHECKLIST_VIRTUALIZE_AT,
  checklistActions,
  checklistItems,
  devWarn,
  filterTreeEditorActions,
  initialTextFilterOp,
  searchChecklistItems,
  textFilterWidget,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { sameData } from "../sameData";
import { requireScope, useScopeActivity } from "../store";
import { useFilterActionOwner } from "./filterActionOwner";

export function useTextFilter<TRow>(
  definition: MaybeRefOrGetter<FilterDef<TRow>>,
  input: MaybeRefOrGetter<FilterFormSource<TRow>>
): ComputedRef<TextFieldWidget> {
  requireScope("useTextFilter");
  const owner = useFilterActionOwner(definition, input);
  const chosen = shallowRef<TextOp>();
  watch(
    () => toValue(definition).key,
    () => {
      chosen.value = undefined;
    },
    { flush: "sync" }
  );
  return computed(() => {
    const def = toValue(definition);
    const own = owner.value;
    const source = own.source;
    return textFilterWidget(
      def,
      source,
      chosen.value ?? initialTextFilterOp(def, source.extra),
      (op) => {
        if (own.allowed()) chosen.value = op;
      }
    );
  });
}
export interface FilterOptionsState {
  readonly options: readonly FilterOption[];
  readonly loading: boolean;
  readonly error?: unknown;
}
/**
 * A filter's choices, from its own list or its loader.
 *
 * A replaced loader cannot publish into its successor, and SSR starts no load.
 * A filter written where its table is drawn brings a new loader with each
 * draw: the choices already there stay while it loads again, and a load that
 * brings the same ones changes nothing.
 */
export function useFilterOptions<TRow>(
  definition: MaybeRefOrGetter<FilterDef<TRow>>
): ComputedRef<FilterOptionsState> {
  requireScope("useFilterOptions");
  const active = useScopeActivity();
  const loaded = shallowRef<FilterOptionsState>({
    options: [],
    loading: false,
  });
  const show = (next: FilterOptionsState): void => {
    if (!sameData(loaded.value, next)) loaded.value = next;
  };
  /** The filter whose loader has answered: loading again shows nothing. */
  let answered: string | undefined;
  watch(
    [() => toValue(definition).options, active, () => toValue(definition).key],
    ([options, enabled, key], _previous, cleanup) => {
      let current = true;
      cleanup(() => {
        current = false;
      });
      if (typeof options !== "function") {
        answered = undefined;
        // A checklist lists what the server counted instead.
        if (options === "auto" && toValue(definition).type !== "checklist")
          devWarn(
            `filter "${key}" uses options: "auto" on a tier with no full dataset — provide an options array or loader.`
          );
        show({
          options: Array.isArray(options) ? options : [],
          loading: false,
        });
        return;
      }
      if (answered !== key) {
        answered = undefined;
        show({ options: [], loading: enabled });
      }
      if (!enabled) return;
      Promise.resolve()
        .then(() => (current ? options() : []))
        .then(
          (value) => {
            if (!current) return;
            answered = key;
            show({ options: value, loading: false });
          },
          (error) => {
            if (!current) return;
            answered = key;
            show({
              options: [],
              loading: false,
              // Never absent: a loader that rejects with nothing failed too.
              error: error ?? new Error("The filter's options did not load."),
            });
            devWarn(
              `async options for filter "${toValue(definition).key}" failed to load.`,
              error
            );
          }
        );
    },
    { immediate: true, flush: "sync" }
  );
  return computed(() => loaded.value);
}
export function useChecklistFilter<TRow>(
  definition: MaybeRefOrGetter<FilterDef<TRow>>,
  input: MaybeRefOrGetter<ChecklistSource<TRow>>
) {
  requireScope("useChecklistFilter");
  const owner = useFilterActionOwner(definition, input);
  const query = shallowRef("");
  return computed(() => {
    const def = toValue(definition);
    const own = owner.value;
    const source = own.source;
    const checklistSource = { ...toValue(input), ...source };
    const { available, items } = checklistItems(def, checklistSource);
    const visible = searchChecklistItems(items, query.value);
    return {
      available,
      items,
      visible,
      query: query.value,
      selected: listFilterValues(source.extra[def.key]),
      virtualize: visible.length >= CHECKLIST_VIRTUALIZE_AT,
      setQuery: (value: string) => {
        if (own.allowed()) query.value = value;
      },
      ...checklistActions(def, checklistSource, visible),
    };
  });
}
export interface FilterTreeOptions<TRow> {
  readonly defs: readonly FilterDef<TRow>[];
  readonly source: Pick<TableSource<TRow>, "filterTree" | "setFilterTree">;
  readonly registry?: FilterTypeRegistry;
  readonly defaultExpanded?: boolean;
}
export function useFilterTree<TRow>(
  input: MaybeRefOrGetter<FilterTreeOptions<TRow>>
) {
  requireScope("useFilterTree");
  const active = useScopeActivity();
  const expanded = shallowRef(
    toValue(input).defaultExpanded ?? !!toValue(input).source.filterTree
  );
  const currentActions = computed(() => {
    const options = toValue(input);
    const write = options.source.setFilterTree;
    if (!write)
      throw new Error(
        "AdaptTable: this source does not support filter-tree writes."
      );
    const first = options.defs[0];
    if (!first)
      throw new Error(
        "AdaptTable: a filter tree requires at least one filter definition."
      );
    return filterTreeEditorActions(
      options.source.filterTree,
      (tree) => {
        if (active.value) toValue(input).source.setFilterTree?.(tree);
      },
      first,
      options.registry ?? defaultFilterRegistry
    );
  });
  return {
    expanded: computed(() => expanded.value),
    setExpanded: (value: boolean) => {
      if (active.value) expanded.value = value;
    },
    tree: computed<QueryFilterGroup | undefined>(
      () => toValue(input).source.filterTree
    ),
    actions: computed(() => ({
      addCondition: (path: readonly number[]) => {
        if (active.value) currentActions.value.addCondition(path);
      },
      addGroup: (path: readonly number[]) => {
        if (active.value) currentActions.value.addGroup(path);
      },
      setCombinator: (path: readonly number[], next: string) => {
        if (active.value) currentActions.value.setCombinator(path, next);
      },
      replace: (
        path: readonly number[],
        next: Parameters<typeof currentActions.value.replace>[1]
      ) => {
        if (active.value) currentActions.value.replace(path, next);
      },
      remove: (path: readonly number[]) => {
        if (active.value) currentActions.value.remove(path);
      },
    })),
  };
}
