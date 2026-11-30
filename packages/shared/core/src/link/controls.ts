/**
 * Plain snapshots of one table's filter, read through a link.
 *
 * Bindings wrap these. They do not keep a second copy of the rules.
 */
import type { ExtraFilters, FilterValue } from "../contracts/columns";
import type { TableRuntimeView } from "../features/tableRuntime";
import {
  clearedFilterExtras,
  type FilterDef,
  filterLabel,
  type FilterOption,
  filterStateKeys,
  RANGE_SUFFIXES,
} from "../filters/filterDefs";
import type { FilterFormSource } from "../filters/filterFormModel";
import { hasActiveHeaderFilter } from "../filters/headerFilterCells";
import { devWarn } from "../utils/devWarn";

/** One bound filter, as a host control reads it. */
export interface FilterControl {
  readonly ready: boolean;
  readonly key: string;
  readonly label: string;
  readonly type: string;
  readonly placeholder: string | undefined;
  readonly options: readonly FilterOption[];
  readonly loadingOptions: boolean;
  readonly value: FilterValue;
  readonly active: boolean;
  readonly set: (value: FilterValue) => void;
  readonly clear: () => void;
  readonly range: FilterRangeControl | undefined;
}

/** The two ends of a date or number range. */
export interface FilterRangeControl {
  readonly start: FilterValue;
  readonly end: FilterValue;
  readonly setStart: (value: FilterValue) => void;
  readonly setEnd: (value: FilterValue) => void;
}

const EMPTY: FilterControl = {
  ready: false,
  key: "",
  label: "",
  type: "",
  placeholder: undefined,
  options: [],
  loadingOptions: false,
  value: undefined,
  active: false,
  set: () => undefined,
  clear: () => undefined,
  range: undefined,
};

function notMounted(name: string): void {
  devWarn(
    `${name}: the linked table has not mounted — compose link.feature in its features`
  );
}

function rangeKeys(
  def: FilterDef,
  registry: TableRuntimeView["filterRegistry"]
): { start: string; end: string } | undefined {
  if (def.type !== "dateRange" && def.type !== "numberRange") return undefined;
  const suffix = RANGE_SUFFIXES[def.type];
  const keys = filterStateKeys(def, registry);
  const start = keys.find((key) => key === def.key + suffix.start);
  const end = keys.find((key) => key === def.key + suffix.end);
  if (start === undefined || end === undefined) return undefined;
  return { start, end };
}

/**
 * The filter `key` on `view`, or a not-ready control when the table or the
 * key is absent.
 *
 * @public
 */
export function filterControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined,
  key: string
): FilterControl {
  if (view === undefined) {
    return {
      ...EMPTY,
      key,
      set: () => notMounted("filterControlOf"),
      clear: () => notMounted("filterControlOf"),
    };
  }
  const def = view.filterDefs?.find((candidate) => candidate.key === key);
  if (def === undefined) {
    const declared = (view.filterDefs ?? []).map((candidate) => candidate.key);
    devWarn(
      `filterControlOf: filter "${key}" is not declared. Declared filters: ${declared.join(", ")}`
    );
    return { ...EMPTY, key };
  }
  const registry = view.filterRegistry;
  const query = view.query;
  const extra = query?.extra ?? {};
  const write = (patch: ExtraFilters): void => {
    query?.setExtras?.(patch);
  };
  const bounds = rangeKeys(def, registry);
  const options = Array.isArray(def.options) ? def.options : [];
  return {
    ready: true,
    key: def.key,
    label: filterLabel(def),
    type: def.type,
    placeholder: def.placeholder,
    options,
    loadingOptions: typeof def.options === "function",
    value: extra[def.key],
    active: hasActiveHeaderFilter({
      def,
      source: { extra } as FilterFormSource<TRow>,
      registry,
    }),
    set: (value) => write({ [def.key]: value }),
    clear: () => write(clearedFilterExtras([def], registry)),
    range: bounds
      ? {
          start: extra[bounds.start],
          end: extra[bounds.end],
          setStart: (value) => write({ [bounds.start]: value }),
          setEnd: (value) => write({ [bounds.end]: value }),
        }
      : undefined,
  };
}
