/**
 * Declarative filters. One definition per filter drives everything the four
 * hand-wired pieces used to: the widget an adapter renders, the URL parsing
 * (array/number keys self-register), the chip labels, and the client-side
 * predicate. Definitions come from two places — a column's `filter` shorthand
 * and the table-level `filters` array — merged by {@link resolveFilterDefs}.
 */

import { localizedColumnPath } from "../columns/resolveColumns";
import type {
  ColumnMetadata,
  ExtraFilters,
  FilterValue,
} from "../contracts/columns";
import type { QueryCondition } from "../contracts/query";
import type { RowCallback } from "../contracts/rowCallback";
import { FILTER_LABELS } from "../labelGroups/filterLabels";
import { joinFilters, type RowFilter, type RowTest } from "../rows/rowTest";
import type { TableLabels } from "../types";
import { devWarn } from "../utils/devWarn";
import { humanizeKey } from "../utils/humanizeKey";
import { getPath, pathReader } from "../utils/path";
import {
  builtInFilterMetadata,
  type FilterMetadataRegistry,
  type FilterType,
} from "./filterMetadata";
import type { FilterTypeRegistry, FilterTypeSpec } from "./filterRegistry";
import {
  DATE_OP_LABEL_KEYS,
  DATE_OPS,
  type DateOp,
  filterOpKey,
  formatFilterChip,
  isEmptyRowValue,
  NUMBER_OP_LABEL_KEYS,
  NUMBER_OPS,
  type NumberOp,
  parseDateOp,
  parseNumberList,
  parseNumberOp,
  parseTextOp,
  TEXT_OP_LABEL_KEYS,
  TEXT_OPS,
  type TextOp,
} from "./operators";
import {
  localDayEndMs,
  relativeTokenLabel,
  resolveRelativeRange,
} from "./relativeDates";
import { choiceTest, shownIn } from "./shownValues";

export { FILTER_TYPES, type FilterType } from "./filterMetadata";

/**
 * Resolve a chip's visible label from its raw extra-filter value.
 *
 * @public
 */
export type ChipLabelResolver = (value: string, extra?: ExtraFilters) => string;

/**
 * One choice in a `select` / `multiSelect` filter.
 *
 * @public
 */
export interface FilterOption {
  /** The value itself. */
  value: string;
  /** Caption shown for the entry. */
  label: string;
}

/**
 * Where a select/multiSelect gets its choices: a static array, `"auto"`
 * (distinct values derived from the data — frontend tier; capped and
 * sorted), or an async loader resolved lazily when the form first renders.
 *
 * @public
 */
export type FilterOptionsSource =
  readonly FilterOption[] | "auto" | (() => Promise<readonly FilterOption[]>);

/**
 * Most distinct values `"auto"` will derive before truncating.
 *
 * @public
 */
export const AUTO_OPTIONS_LIMIT = 50;

/**
 * Default maximum static choices published to an assistant. A longer list
 * is omitted rather than truncated, so the model cannot treat a sample as
 * the full set.
 *
 * @public
 */
export const FILTER_AI_OPTIONS_LIMIT = AUTO_OPTIONS_LIMIT;

/**
 * What an assistant may see of one filter. `false` on {@link FilterDef.ai}
 * hides the filter entirely. This object keeps the filter visible and
 * controls only the option list.
 *
 * @public
 */
export interface FilterAiOptions {
  /**
   * Option list for the assistant.
   * `false` — never send values.
   * a number — send values only when the static list is this long or shorter.
   * Omit — `FILTER_AI_OPTIONS_LIMIT`.
   */
  readonly options?: false | number;
}

/**
 * A full, standalone filter definition (the `filters` array form).
 *
 * @public
 */
export interface FilterDef<TRow = unknown> {
  /**
   * State key in the filter bag (and the `f_<key>` URL param). Doubles as
   * the row's data path for the client-side predicate — dot paths reach
   * nested values (`"department.name"`) — unless `getValue` overrides it.
   */
  key: string;
  /**
   * Column key the header filter row places this widget under.
   * Defaults to `key` when the filter bag and the column share a
   * name; set it when they differ (`key: "name"` under `column: "person"`).
   */
  column?: string;
  /**
   * The widget shape. Built-ins are {@link FilterType}; any other string
   * is a custom type that must be registered on `filterTypes`.
   */
  type: string;
  /** Widget + chip label. Defaults to a humanized `key` ("hiredAt" → "Hired At"). */
  label?: string;
  /** Choices for `select` / `multiSelect` — see {@link FilterOptionsSource}. */
  options?: FilterOptionsSource;
  /** Row-value extractor for the client-side predicate; defaults to `key` as a path. */
  getValue?: RowCallback<[row: NoInfer<TRow>], unknown>;
  /** Placeholder for text-like inputs. */
  placeholder?: string;
  /**
   * What the assistant may see. `false` hides this filter.
   * `{ options: false }` keeps the filter and omits the value list.
   * `{ options: 10 }` sends values only when the static list is that
   * long or shorter. Omit and the filter is visible, with values sent
   * only when there are `FILTER_AI_OPTIONS_LIMIT` or fewer static
   * choices.
   */
  ai?: false | FilterAiOptions;
  /**
   * Draw this filter yourself: it leaves the Filters popover, the drawer, the
   * AND/OR builder, the header filter row and the header funnel. Its state,
   * URL key, chip and AI entry stay.
   */
  external?: boolean;
}

/**
 * The column-level shorthand: a bare type, or a definition without `key` /
 * `label` (both inherited from the column).
 *
 * @public
 */
export type ColumnFilter<TRow = unknown> =
  FilterType | (Omit<FilterDef<TRow>, "key" | "label"> & { label?: string });

/**
 * Suffix pair used by the two-field range types.
 *
 * @public
 */
export const RANGE_SUFFIXES = {
  dateRange: { start: "From", end: "To" },
  numberRange: { start: "Min", end: "Max" },
} as const;

/**
 * The state keys a definition reads/writes in the filter bag.
 *
 * @public
 */
export function filterStateKeys(
  def: Pick<FilterDef, "key" | "type">,
  registry?: FilterTypeRegistry
): string[] {
  const spec = registry?.get(def.type);
  if (spec) return spec.stateKeys(def);
  return [def.key];
}

/**
 * Coerce a row value to a boolean, or `undefined` when it has no truth.
 *
 * @public
 */
export function coerceBooleanValue(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  if (typeof value === "string") {
    const token = value.trim().toLowerCase();
    if (token === "true" || token === "yes") return true;
    if (token === "false" || token === "no") return false;
    if (token === "") return undefined;
  }
  if (value == null) return undefined;
  return Boolean(value);
}

function booleanChoiceOn(value: FilterValue): boolean {
  return value === "true" || value === 1;
}

/**
 * Merge column-declared filters with the standalone `filters` array into the
 * final ordered definition list: column filters first (in column order), then
 * standalone definitions. A standalone definition with the same `key` as a
 * column filter WINS — documented override semantics, with a development
 * warning so accidental duplication is visible.
 *
 * @public
 */
export function resolveFilterDefs<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  filters: readonly FilterDef<TRow>[] | undefined,
  locale?: string
): FilterDef<TRow>[] {
  const standalone = filters ?? [];
  const standaloneKeys = new Set(standalone.map((d) => d.key));
  const fromColumns: FilterDef<TRow>[] = [];
  for (const column of columns) {
    if (!column.filter) continue;
    const base =
      typeof column.filter === "string"
        ? { type: column.filter }
        : column.filter;
    if (standaloneKeys.has(column.key)) {
      devWarn(
        `column "${column.key}" declares a filter but \`filters\` also defines that key — using the \`filters\` definition. Remove one to silence this.`
      );
      continue;
    }
    // A localized column's filter matches against the same locale-resolved
    // path the cell shows (unless the shorthand brings its own getValue).
    const path = localizedColumnPath(column, locale);
    const declaredLabel =
      typeof base === "object" &&
      "label" in base &&
      typeof base.label === "string"
        ? base.label
        : undefined;
    const def = {
      key: column.key,
      label:
        declaredLabel ??
        (typeof column.header === "string" ? column.header : undefined),
      ...(path === column.key ? {} : { getValue: pathReader(path) }),
      ...base,
    } as FilterDef<TRow>;
    const declared = typeof base === "object" && "getValue" in base;
    fromColumns.push(shownIn(def, column, declared));
  }
  const listed = standalone.map((def) => {
    const column = columns.find((candidate) => candidate.key === def.key);
    return column
      ? shownIn(
          withColumnPath(def, localizedColumnPath(column, locale)),
          column,
          def.getValue !== undefined
        )
      : def;
  });
  return [...fromColumns, ...listed];
}

/**
 * A listed filter on a localized column reads its own field, and the field
 * the column shows when its own holds no value.
 */
function withColumnPath<TRow>(
  def: FilterDef<TRow>,
  path: string
): FilterDef<TRow> {
  if (def.getValue || path === def.key) return def;
  const own = pathReader(def.key);
  const localized = pathReader(path);
  return { ...def, getValue: (row: TRow) => own(row) ?? localized(row) };
}

/**
 * The definitions the built-in filter UI draws: every one without `external`.
 *
 * @public
 */
export function drawnFilterDefs<TRow>(
  defs: readonly FilterDef<TRow>[]
): FilterDef<TRow>[] {
  return defs.filter((def) => def.external !== true);
}

/**
 * Resolved label for a definition (explicit, else humanized key).
 *
 * @public
 */
export function filterLabel(def: Pick<FilterDef, "key" | "label">): string {
  return def.label ?? humanizeKey(def.key);
}

const has = (extra: ExtraFilters, key: string): boolean => {
  const v = extra[key];
  if (v == null || v === "") return false;
  return !Array.isArray(v) || v.length > 0;
};

/** A row value as comparable text; non-primitives never match anything. */
function valueText(value: unknown): string {
  switch (typeof value) {
    case "string":
      return value;
    case "number":
    case "boolean":
    case "bigint":
      return String(value);
    default:
      return "";
  }
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The year, month index and day of a date-only string. */
function dateOnlyParts(text: string): [number, number, number] {
  const [year = 0, month = 1, day = 1] = text.split("-").map(Number);
  return [year, month - 1, day];
}

/**
 * One coercion path for everything `dateRange` compares — row values and
 * bounds alike. The timezone rule: a date-only string (`"2026-01-31"`,
 * what date pickers and the URL carry) means that day in the USER'S LOCAL
 * timezone; a `Date`, an epoch-milliseconds number, or a datetime string
 * is an absolute instant. Comparing local day windows against absolute
 * row instants keeps boundary days stable in every timezone.
 *
 * @returns Epoch milliseconds, or `NaN` for anything unparseable.
 */
function dateValueToEpochMs(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  const text = value.trim();
  if (text === "") return Number.NaN;
  if (DATE_ONLY_RE.test(text)) {
    const [year, monthIndex, day] = dateOnlyParts(text);
    return new Date(year, monthIndex, day).getTime();
  }
  return new Date(text).getTime();
}

/**
 * A row value as a number for range filtering, or `NaN` when the row has
 * no numeric value. `Number(null)` and `Number("")` are `0`, which would
 * silently include no-value rows in any range spanning zero — so only
 * real numbers and non-empty numeric strings qualify.
 */
function numericRowValue(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return Number.NaN;
}

/** How a text operator reads a row's lowercased text. */
function textTest(
  op: Exclude<TextOp, "empty" | "notEmpty">,
  needle: string
): (text: string) => boolean {
  switch (op) {
    case "eq":
      return (text) => text === needle;
    case "neq":
      return (text) => text !== needle;
    case "contains":
      return (text) => text !== "" && text.includes(needle);
    case "notContains":
      return (text) => !text.includes(needle);
    case "startsWith":
      return (text) => text !== "" && text.startsWith(needle);
    case "endsWith":
      return (text) => text !== "" && text.endsWith(needle);
  }
}

/**
 * The latest instant a bound includes: the last millisecond of its local
 * calendar day for a date-only bound, the instant itself otherwise.
 */
function dateUpperBoundMs(bound: FilterValue): number {
  if (typeof bound === "string" && DATE_ONLY_RE.test(bound.trim())) {
    return localDayEndMs(...dateOnlyParts(bound.trim()));
  }
  return dateValueToEpochMs(bound);
}

/** How a date operator reads a row's instant, with its bounds parsed once. */
function dateTest(
  op: DateOp | undefined,
  extra: ExtraFilters,
  fromKey: string,
  toKey: string
): (time: number) => boolean {
  if (op === "empty") return Number.isNaN;
  if (op === "relative") {
    const range = resolveRelativeRange(String(extra[fromKey] ?? ""));
    if (!range) return () => true;
    return (time) => time >= range.startMs && time <= range.endMs;
  }
  const from = has(extra, fromKey) ? extra[fromKey] : undefined;
  const to = has(extra, toKey) ? extra[toKey] : undefined;
  if (op === "before" && to !== undefined) {
    const limit = dateValueToEpochMs(to);
    return (time) => time < limit;
  }
  if (op === "after" && from !== undefined) {
    const limit = dateUpperBoundMs(from);
    return (time) => time > limit;
  }
  if (op === "on") {
    const day = from ?? to;
    if (day === undefined) return (time) => !Number.isNaN(time);
    const start = dateValueToEpochMs(day);
    const end = dateUpperBoundMs(day);
    return (time) => time >= start && time <= end;
  }
  return withinTest(
    from === undefined ? Number.NaN : dateValueToEpochMs(from),
    to === undefined ? Number.NaN : dateUpperBoundMs(to)
  );
}

/** Inside both bounds, where a bound that is no number holds nothing back. */
function withinTest(low: number, high: number): (value: number) => boolean {
  const lowest = Number.isNaN(low) ? -Infinity : low;
  const highest = Number.isNaN(high) ? Infinity : high;
  return (value) => value >= lowest && value <= highest;
}

/** How a number operator reads a row's number, with its bounds parsed once. */
function numberTest(
  op: NumberOp | undefined,
  extra: ExtraFilters,
  minKey: string,
  maxKey: string,
  listKey: string
): (value: number) => boolean {
  if (op === "in" || op === "notIn") {
    const list = new Set(parseNumberList(extra[listKey]));
    const listed = op === "in";
    return (value) => !Number.isNaN(value) && list.has(value) === listed;
  }
  const min = has(extra, minKey) ? Number(extra[minKey]) : Number.NaN;
  const max = has(extra, maxKey) ? Number(extra[maxKey]) : Number.NaN;
  switch (op) {
    case "eq":
      return (value) => value === min;
    case "neq":
      return Number.isNaN(min)
        ? () => false
        : (value) => !Number.isNaN(value) && value !== min;
    case "gt":
      return (value) => value > min;
    case "gte":
      return (value) => value >= min;
    case "lt":
      return (value) => value < max;
    case "lte":
      return (value) => value <= max;
    default:
      return withinTest(min, max);
  }
}

function textFilterActive(extra: ExtraFilters, key: string): boolean {
  const op = parseTextOp(extra[filterOpKey(key)]);
  if (op === "empty" || op === "notEmpty") return true;
  return has(extra, key);
}

function dateFilterActive(
  extra: ExtraFilters,
  key: string,
  fromKey: string,
  toKey: string
): boolean {
  const op = parseDateOp(extra[filterOpKey(key)]);
  if (op === "empty") return true;
  if (op === "relative") return has(extra, fromKey);
  return has(extra, fromKey) || has(extra, toKey);
}

function numberFilterActive(
  extra: ExtraFilters,
  key: string,
  minKey: string,
  maxKey: string
): boolean {
  const op = parseNumberOp(extra[filterOpKey(key)]);
  if (op === "in" || op === "notIn") return has(extra, key);
  return has(extra, minKey) || has(extra, maxKey);
}

/** How a filter reads its value from a row. */
function rowReader<TRow>(def: FilterDef<TRow>): (row: TRow) => unknown {
  return def.getValue ? (row) => def.getValue?.(row) : pathReader(def.key);
}

/**
 * A type's `match` from the one place its rule is written: what one set of
 * values keeps, or `undefined` when they set no filter. The rule travels on
 * the function, so a spec that brings its own `match` runs its own.
 */
type PrepareMatch = <TRow>(
  def: FilterDef<TRow>,
  extra: ExtraFilters
) => RowTest<TRow>;

type PreparedMatch = FilterTypeSpec["match"] & { prepare?: PrepareMatch };

function matching(prepare: PrepareMatch): PreparedMatch {
  const match: FilterTypeSpec["match"] = (def, extra, row) =>
    prepare(def, extra)?.(row) ?? true;
  return Object.assign(match, { prepare });
}

function asConditionScalar(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

function asConditionList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  const one = asConditionScalar(value);
  return one == null ? [] : [one];
}

function asConditionPair(value: unknown): {
  a: string | undefined;
  b: string | undefined;
} {
  if (Array.isArray(value)) {
    return { a: asConditionScalar(value[0]), b: asConditionScalar(value[1]) };
  }
  return { a: asConditionScalar(value), b: undefined };
}

function rangeConditionToExtra<TRow>(
  def: FilterDef<TRow>,
  condition: QueryCondition,
  flavour: "dateRange" | "numberRange"
): ExtraFilters {
  const opKey = filterOpKey(def.key);
  const op = condition.op;
  const suffixes = RANGE_SUFFIXES[flavour];
  const lowKey = def.key + suffixes.start;
  const highKey = def.key + suffixes.end;
  if (op === "empty" || op === "notEmpty") return { [opKey]: op };
  if (op === "in" || op === "notIn") {
    const list = asConditionList(condition.value);
    return { [def.key]: list.length > 0 ? list : undefined, [opKey]: op };
  }
  if (op === "between") {
    const { a, b } = asConditionPair(condition.value);
    return { [lowKey]: a, [highKey]: b, [opKey]: op };
  }
  if (op === "before" || op === "lte" || op === "lt") {
    return { [highKey]: asConditionScalar(condition.value), [opKey]: op };
  }
  return { [lowKey]: asConditionScalar(condition.value), [opKey]: op };
}

function scalarConditionToExtra<TRow>(
  def: FilterDef<TRow>,
  condition: QueryCondition
): ExtraFilters {
  return {
    [def.key]: asConditionScalar(condition.value),
    [filterOpKey(def.key)]: condition.op,
  };
}

function listConditionToExtra<TRow>(
  def: FilterDef<TRow>,
  condition: QueryCondition
): ExtraFilters {
  const list = asConditionList(condition.value);
  return { [def.key]: list.length > 0 ? list : undefined };
}

function textStateKeys(def: Pick<FilterDef, "key">): string[] {
  return [def.key, filterOpKey(def.key)];
}

function rangeStateKeys(
  def: Pick<FilterDef, "key">,
  flavour: "dateRange" | "numberRange"
): string[] {
  const s = RANGE_SUFFIXES[flavour];
  const pair = [def.key + s.start, def.key + s.end, filterOpKey(def.key)];
  return flavour === "numberRange" ? [def.key, ...pair] : pair;
}

function textSpec(): FilterTypeSpec {
  return {
    ...builtInFilterMetadata("text"),
    ops: TEXT_OPS,
    defaultOp: "contains",
    stateKeys: textStateKeys,
    match: matching((def, extra) => {
      if (!textFilterActive(extra, def.key)) return undefined;
      const read = rowReader(def);
      const op = parseTextOp(extra[filterOpKey(def.key)]);
      if (op === "empty") return (row) => isEmptyRowValue(read(row));
      if (op === "notEmpty") return (row) => !isEmptyRowValue(read(row));
      const test = textTest(op, String(extra[def.key] ?? "").toLowerCase());
      return (row) => test(valueText(read(row)).toLowerCase());
    }),
    chips: (def) => {
      const label = filterLabel(def);
      return {
        [def.key]: (v: string, extra?: ExtraFilters) =>
          textChipLabel(label, v, extra, def.key),
        [filterOpKey(def.key)]: (v: string) => emptyOpChip(label, v),
      };
    },
    conditionToExtra: scalarConditionToExtra,
  };
}

function selectSpec(type: "select"): FilterTypeSpec {
  return {
    ...builtInFilterMetadata(type),
    ops: ["eq"],
    defaultOp: "eq",
    stateKeys: (def) => [def.key],
    match: matching((def, extra) => {
      if (!has(extra, def.key)) return undefined;
      const read = rowReader(def);
      const choice = String(extra[def.key]);
      return (row) => valueText(read(row)) === choice;
    }),
    chips: (def) => ({
      [def.key]: (v: string) => `${filterLabel(def)}: ${optionLabel(def, v)}`,
    }),
    conditionToExtra: scalarConditionToExtra,
  };
}

function listSpec(type: "multiSelect" | "checklist"): FilterTypeSpec {
  return {
    ...builtInFilterMetadata(type),
    ops: ["in"],
    defaultOp: "in",
    stateKeys: (def) => [def.key],
    match: matching((def, extra) => {
      if (!has(extra, def.key)) return undefined;
      const read = rowReader(def);
      const selected = extra[def.key];
      const list = new Set(
        Array.isArray(selected) ? selected : [String(selected)]
      );
      return (row) => list.has(valueText(read(row)));
    }),
    chips: (def) => ({
      [def.key]: (v: string) => `${filterLabel(def)}: ${optionLabel(def, v)}`,
    }),
    conditionToExtra: listConditionToExtra,
  };
}

function booleanSpec(): FilterTypeSpec {
  return {
    ...builtInFilterMetadata("boolean"),
    ops: ["eq"],
    defaultOp: "eq",
    stateKeys: (def) => [def.key],
    match: matching((def, extra) => {
      if (!has(extra, def.key)) return undefined;
      const read = rowReader(def);
      const choice = booleanChoiceOn(extra[def.key]);
      return (row) => coerceBooleanValue(read(row)) === choice;
    }),
    chips: (def) => ({
      [def.key]: (v: string) =>
        `${filterLabel(def)}: ${
          booleanChoiceOn(v) ? FILTER_LABELS.boolTrue : FILTER_LABELS.boolFalse
        }`,
    }),
    conditionToExtra: scalarConditionToExtra,
  };
}

function rangeSpec(flavour: "dateRange" | "numberRange"): FilterTypeSpec {
  const isDate = flavour === "dateRange";
  return {
    ...builtInFilterMetadata(flavour),
    ops: isDate ? DATE_OPS : NUMBER_OPS,
    defaultOp: isDate ? "on" : "gte",
    stateKeys: (def) => rangeStateKeys(def, flavour),
    match: matching((def, extra) => {
      const low = def.key + RANGE_SUFFIXES[flavour].start;
      const high = def.key + RANGE_SUFFIXES[flavour].end;
      const op = extra[filterOpKey(def.key)];
      const read = rowReader(def);
      if (isDate) {
        if (!dateFilterActive(extra, def.key, low, high)) return undefined;
        const test = dateTest(parseDateOp(op), extra, low, high);
        return (row) => test(dateValueToEpochMs(read(row)));
      }
      if (!numberFilterActive(extra, def.key, low, high)) return undefined;
      const test = numberTest(parseNumberOp(op), extra, low, high, def.key);
      return (row) => test(numericRowValue(read(row)));
    }),
    chips: (def) => {
      const label = filterLabel(def);
      const low = def.key + RANGE_SUFFIXES[flavour].start;
      const high = def.key + RANGE_SUFFIXES[flavour].end;
      const flavourName = isDate ? "date" : "number";
      const chips: Record<string, ChipLabelResolver> = {
        [low]: (v, extra) =>
          rangeChipLabel(label, v, extra, def.key, "low", flavourName),
        [high]: (v, extra) =>
          rangeChipLabel(label, v, extra, def.key, "high", flavourName),
        [filterOpKey(def.key)]: (v) => emptyOpChip(label, v),
      };
      if (!isDate) {
        chips[def.key] = (v, extra) =>
          rangeChipLabel(label, v, extra, def.key, "low", "number");
      }
      return chips;
    },
    conditionToExtra: (def, condition) =>
      rangeConditionToExtra(def, condition, flavour),
  };
}

/**
 * The text filter's rules: its operators, predicate, chips and URL keys.
 *
 * A kit's text widget carries these, so a table that draws only text filters
 * carries only text rules.
 *
 * @returns The `"text"` type.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function textFilterSpecs(): readonly FilterTypeSpec[] {
  return [textSpec()];
}

/**
 * The single-choice filter's rules.
 *
 * @returns The `"select"` type.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function selectFilterSpecs(): readonly FilterTypeSpec[] {
  return [selectSpec("select")];
}

/**
 * The multiple-choice filter's rules.
 *
 * @returns The `"multiSelect"` type.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function multiSelectFilterSpecs(): readonly FilterTypeSpec[] {
  return [listSpec("multiSelect")];
}

/**
 * The checklist filter's rules.
 *
 * @returns The `"checklist"` type.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function checklistFilterSpecs(): readonly FilterTypeSpec[] {
  return [listSpec("checklist")];
}

/**
 * The yes/no filter's rules.
 *
 * @returns The `"boolean"` type.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function booleanFilterSpecs(): readonly FilterTypeSpec[] {
  return [booleanSpec()];
}

/**
 * The date and number range filters' rules, relative dates included.
 *
 * @returns The `"dateRange"` and `"numberRange"` types.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rangeFilterSpecs(): readonly FilterTypeSpec[] {
  return [rangeSpec("dateRange"), rangeSpec("numberRange")];
}

/** Built-in specs — imported only by {@link defaultFilterRegistry}. */
export function createBuiltInFilterSpecs(): FilterTypeSpec[] {
  return [
    textSpec(),
    selectSpec("select"),
    listSpec("multiSelect"),
    listSpec("checklist"),
    booleanSpec(),
    rangeSpec("dateRange"),
    rangeSpec("numberRange"),
  ];
}

/**
 * Build one definition's client-side predicate (true = row matches).
 *
 * @public
 */
export function filterPredicate<TRow>(
  def: FilterDef<TRow>,
  registry: FilterTypeRegistry
): (row: TRow, extra: ExtraFilters) => boolean {
  const spec = registry.get(def.type);
  if (!spec) {
    devWarn(`Unknown filter type "${def.type}"`);
    return () => true;
  }
  const predicate: RowFilter<TRow, ExtraFilters> = (row, extra) =>
    spec.match(def, extra, row);
  const rule: { readonly match: PreparedMatch } = spec;
  const { prepare } = rule.match;
  if (prepare) predicate.prepare = (extra) => prepare(def, extra);
  return predicate;
}

/**
 * Everything the table engine derives from the resolved definitions.
 *
 * @public
 */
export interface FilterRuntime<TRow> {
  /**
   * Authored predicate semantics supplied by a filter engine, independent of
   * rows and generated callbacks. Custom engines change this key when the
   * same engine's predicate meaning changes; without it the data controller
   * tracks only engine replacement and host-predicate presence.
   */
  readonly filterKey?: string;
  /** The merged, ordered definitions (drives the auto-built form). */
  defs: readonly FilterDef<TRow>[];
  /** Keys whose URL values parse as comma-separated arrays. */
  arrayExtraKeys: string[];
  /** Keys whose URL values parse as numbers. */
  numberExtraKeys: string[];
  /** Chip label resolvers, one per state key. */
  filterLabels: Record<string, ChipLabelResolver>;
  /** AND-composed client-side predicate across every definition. */
  filterFn: (row: TRow, extra: ExtraFilters) => boolean;
  /** Type registry used to derive this runtime. */
  registry: FilterTypeRegistry;
}

const optionLabel = (
  def: Pick<FilterDef, "options">,
  value: string
): string => {
  // Only materialized arrays can map values to labels; `"auto"` is
  // materialized before the runtime builds, and async options label their
  // chips with the raw value until loaded.
  if (!Array.isArray(def.options)) return value;
  const options: readonly FilterOption[] = def.options;
  return options.find((o) => o.value === value)?.label ?? value;
};

function opWord(
  labels: Readonly<Partial<TableLabels>>,
  key: keyof TableLabels
): string {
  const value = labels[key];
  return typeof value === "string" ? value : key;
}

function textChipLabel(
  field: string,
  value: string,
  extra: ExtraFilters | undefined,
  key: string
): string {
  const op = parseTextOp(extra?.[filterOpKey(key)]);
  return formatFilterChip(
    field,
    opWord(FILTER_LABELS, TEXT_OP_LABEL_KEYS[op]),
    value
  );
}

function rangeChipLabel(
  field: string,
  value: string,
  extra: ExtraFilters | undefined,
  key: string,
  side: "low" | "high",
  flavour: "number" | "date"
): string {
  const raw = extra?.[filterOpKey(key)];
  if (flavour === "number") {
    const op = parseNumberOp(raw);
    if (op && op !== "between") {
      return formatFilterChip(
        field,
        opWord(FILTER_LABELS, NUMBER_OP_LABEL_KEYS[op]),
        value
      );
    }
  } else {
    const op = parseDateOp(raw);
    if (op === "relative") {
      return formatFilterChip(field, relativeTokenLabel(value, FILTER_LABELS));
    }
    if (op && op !== "between") {
      return formatFilterChip(
        field,
        opWord(FILTER_LABELS, DATE_OP_LABEL_KEYS[op]),
        value
      );
    }
  }
  return side === "low" ? `${field} ≥ ${value}` : `${field} ≤ ${value}`;
}

function emptyOpChip(field: string, token: string): string {
  if (token === "empty") {
    return formatFilterChip(field, FILTER_LABELS.opEmpty);
  }
  if (token === "notEmpty") {
    return formatFilterChip(field, FILTER_LABELS.opNotEmpty);
  }
  return "";
}

/**
 * The filter state keys whose URL values parse as lists and as numbers.
 *
 * @param defs - The filter definitions.
 * @param registry - The types the definitions name.
 * @returns The list-valued keys and the number-valued keys.
 */
export function filterUrlKeys(
  defs: readonly Pick<FilterDef, "key" | "type">[],
  registry: FilterMetadataRegistry
): { arrayExtraKeys: string[]; numberExtraKeys: string[] } {
  const arrayExtraKeys: string[] = [];
  const numberExtraKeys: string[] = [];
  for (const def of defs) {
    const spec = registry.get(def.type);
    if (!spec) continue;
    if (spec.urlArray) arrayExtraKeys.push(def.key);
    if (spec.urlNumberKeys) {
      const s = RANGE_SUFFIXES.numberRange;
      numberExtraKeys.push(def.key + s.start, def.key + s.end);
    }
  }
  return { arrayExtraKeys, numberExtraKeys };
}

/**
 * The keys of the filters drawn as a checklist: the ones whose distinct
 * values a server counts.
 *
 * @param defs - The filter definitions.
 * @param registry - The types the definitions name.
 * @returns The checklist filters' keys.
 */
export function checklistFilterKeys(
  defs: readonly Pick<FilterDef, "key" | "type">[],
  registry: FilterMetadataRegistry
): string[] {
  return defs
    .filter(
      (def) => (registry.get(def.type)?.widget ?? def.type) === "checklist"
    )
    .map((def) => def.key);
}

/**
 * Derive the full runtime (URL keys, chips, predicate) from definitions.
 *
 * @public
 */
export function buildFilterRuntime<TRow>(
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry
): FilterRuntime<TRow> {
  const { arrayExtraKeys, numberExtraKeys } = filterUrlKeys(defs, registry);
  const filterLabels: Record<string, ChipLabelResolver> = {};
  const predicates = defs.map((def) => filterPredicate(def, registry));

  for (const def of defs) {
    const spec = registry.get(def.type);
    if (spec) Object.assign(filterLabels, spec.chips(def));
  }

  return {
    defs,
    arrayExtraKeys,
    numberExtraKeys,
    filterLabels,
    filterFn: joinFilters(() => predicates),
    registry,
  };
}

/**
 * The cleared state for every key a definition list owns.
 *
 * @public
 */
export function clearedFilterExtras<TRow>(
  defs: readonly FilterDef<TRow>[],
  registry?: FilterTypeRegistry
): ExtraFilters {
  const out: Record<string, FilterValue> = {};
  for (const def of defs) {
    for (const key of filterStateKeys(def, registry)) out[key] = undefined;
  }
  return out;
}

/**
 * Materialize `"auto"` option sources from the data: the distinct values of
 * each such definition's row projection, sorted, capped at
 * `AUTO_OPTIONS_LIMIT`. A value no cell of its column shows is left out. Static arrays and async loaders pass through
 * untouched. Run BEFORE `buildFilterRuntime` so chips can label the
 * derived values.
 *
 * @public
 */
export function materializeAutoOptions<TRow>(
  defs: readonly FilterDef<TRow>[],
  rows: readonly TRow[]
): FilterDef<TRow>[] {
  return defs.map((def) => {
    if (def.options !== "auto") return def;
    const shows = choiceTest(def);
    const seen = new Set<string>();
    for (const row of rows) {
      const text = valueText(
        def.getValue ? def.getValue(row) : getPath(row, def.key)
      );
      if (text !== "" && !seen.has(text) && (!shows || shows(row)))
        seen.add(text);
      if (seen.size > AUTO_OPTIONS_LIMIT) break;
    }
    const options = [...seen]
      .sort((a, b) => a.localeCompare(b))
      .slice(0, AUTO_OPTIONS_LIMIT)
      .map((value) => ({ value, label: value }));
    return { ...def, options };
  });
}
