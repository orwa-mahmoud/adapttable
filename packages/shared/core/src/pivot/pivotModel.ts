/**
 * The pivot engine: rows down the side, dimensions across the top, a measure
 * in every cell.
 *
 * A pivot is the one table shape a data grid cannot fake. Grouping answers
 * "what are the totals per team"; a pivot answers "what are the totals per
 * team **per quarter**", and the second dimension has to become columns that
 * did not exist in the data. Everything downstream — the header tree, the
 * subtotals, the collapse state — follows from that one move.
 *
 * This module is the whole calculation and none of the rendering. It takes
 * rows and a configuration and returns a flat list of lines with a depth and
 * a kind, plus the column tree they line up against. An adapter renders that
 * with its own table markup; nothing here knows what a `<td>` is.
 *
 * Three decisions worth stating, because they are the ones a reader will
 * check:
 *
 * Subtotals are **header** rows, not footers. That is what makes collapsing
 * work: a collapsed group still shows its own line with its own totals,
 * rather than vanishing or leaving a footer with nothing above it. It also
 * matches how grouping already reads in this table, where the aggregates sit
 * in the group header.
 *
 * Values resolve as `resolveAggregateValue` does, so a column's `sortValue`
 * decides what gets aggregated — exactly as it does for sorting, grouping and
 * the summary row. A pivot that read raw fields would disagree with the
 * footer of the same table.
 *
 * A missing dimension value is its own bucket, labelled by
 * {@link PIVOT_BLANK}, rather than being dropped. Rows that fall in no column
 * silently disappearing is how a pivot table lies about a total.
 */
import { showsNothing } from "../columns/columnValue";
import type {
  AggregateName,
  AggregateOrderedValue,
  Aggregator,
  ColumnMetadata,
  ColumnModel,
} from "../contracts/columns";
import type { DisplayValue } from "../display";
import { compareValues } from "../sort/compare";
import { pathReader } from "../utils/path";
import {
  PIVOT_GRAND_TOTAL_KEY,
  pivotLeafKey,
  pivotPathKey,
  pivotTotalLeafKey,
} from "./pivotKeys";

export type { AggregateName, Aggregator } from "../aggregate/aggregate";
export type { SortableValue } from "../types";

// Keys are built in `./pivotKeys`, which the server translator and the URL
// codec share, so the three agree by construction rather than by copying. The
// grand-total key is the one of them a host compares against, so the engine is
// still where it is exported from.
export { PIVOT_GRAND_TOTAL_KEY };

/**
 * The label a dimension value gets when the row has none.
 *
 * @public
 */
export const PIVOT_BLANK = "—";

/**
 * One computed value per cell.
 *
 * @public
 */
export interface PivotMeasure {
  /** The column key whose values are aggregated. */
  key: string;
  /**
   * A built-in name, a name registered on the table that called
   * `pivot`, or your own function.
   */
  agg: AggregateName | (string & {}) | Aggregator;
  /** Header caption. Defaults to the column key. */
  label?: string;
}

/**
 * What to pivot, and how.
 *
 * @public
 */
export interface PivotConfig {
  /** Dimensions down the side, outermost first. Empty pivots to one line. */
  rows: readonly string[];
  /** Dimensions across the top, outermost first. Empty gives measure columns. */
  columns: readonly string[];
  /** What every cell computes. At least one, or there is nothing to show. */
  measures: readonly PivotMeasure[];
  /** A totals line for every level above the innermost. Defaults to `true`. */
  subtotals?: boolean;
  /** A grand-total line across everything. Defaults to `true`. */
  grandTotals?: boolean;
}

/**
 * A node in the column header tree.
 *
 * @public
 */
export interface PivotColumnNode {
  /** The dimension value this node stands for. */
  label: string;
  /** Its full path from the outermost dimension. */
  path: readonly string[];
  /** How many leaf columns sit under it — the header cell's `colSpan`. */
  span: number;
  /** Nested dimension values, or empty at the innermost level. */
  children: readonly PivotColumnNode[];
}

/**
 * One rendered column: a column path plus the measure shown in it.
 *
 * @public
 */
export interface PivotColumnLeaf {
  /** Stable key for React and for column-level state. */
  key: string;
  /** The column-dimension values, outermost first. Empty without any. */
  path: readonly string[];
  /** The measure this column shows. */
  measure: PivotMeasure;
  /** Whether this is the grand-total column rather than a real path. */
  total: boolean;
}

/**
 * What a line in the body is.
 *
 * @public
 */
export type PivotRowKind = "leaf" | "subtotal" | "grandTotal";

/**
 * One rendered line.
 *
 * @public
 */
export interface PivotRow {
  /** Stable id — also the collapse key for a `subtotal` line. */
  key: string;
  /** The row-dimension values, outermost first. */
  path: readonly string[];
  /** Nesting level, 0 for the outermost. */
  depth: number;
  /** Whether this line is a data line, a subtotal, or the grand total. */
  kind: PivotRowKind;
  /** The dimension value this line is labelled with. */
  label: string;
  /** One value per entry of {@link PivotResult.columnLeaves}, in order. */
  cells: readonly (DisplayValue | undefined)[];
  /** How many source rows it covers — for "12 rows" affordances. */
  count: number;
}

/**
 * The whole pivot, ready to render.
 *
 * @public
 */
export interface PivotResult {
  /** The column header tree; empty when there are no column dimensions. */
  columnTree: readonly PivotColumnNode[];
  /** The rendered columns, left to right — the order every row's cells use. */
  columnLeaves: readonly PivotColumnLeaf[];
  /** Every line of the body, in render order. */
  rows: readonly PivotRow[];
  /** Depth of the row-header area — how many dimensions are down the side. */
  rowDepth: number;
}

/**
 * Options for `pivot`.
 *
 * @public
 */
export interface PivotOptions<TRow> {
  /**
   * Columns, so dimension and measure values resolve through `sortValue`
   * exactly as sorting and grouping do.
   */
  columns?: readonly ColumnModel<TRow>[];
  /** Format a computed cell. Receives the raw result and the measure. */
  format?: (
    value: DisplayValue | undefined,
    measure: PivotMeasure
  ) => DisplayValue | undefined;
  /**
   * Subtotal keys the user has collapsed. A collapsed line keeps its own
   * totals and drops everything beneath it.
   */
  collapsed?: ReadonlySet<string>;
  /**
   * Aggregators the calling table has registered by name. Built-in names
   * resolve without this; a standalone `pivot()` that never passes a map
   * keeps today's behaviour. The pivot entry must not look the host up
   * itself — that would drag the feature host into every pivot import.
   */
  aggregators?: ReadonlyMap<string, Aggregator>;
}

/** The label for a dimension value, with a bucket for "no value". */
function dimensionLabel(value: AggregateOrderedValue): string {
  if (value === undefined || value === null || value === "") return PIVOT_BLANK;
  return String(value);
}

/**
 * Reads one column's value from a row, exactly as `resolveAggregateValue`
 * does, with a data path split once for all of them.
 */
function valueReader<TRow>(
  key: string,
  column: ColumnMetadata<TRow> | undefined
): (row: TRow) => AggregateOrderedValue {
  if (column?.sortValue) return (row) => column.sortValue?.(row);
  const read = pathReader(key);
  return (row) => read(row) as AggregateOrderedValue;
}

/**
 * Each row's label under one dimension. A value that no cell of its column
 * shows counts as no value.
 */
function dimensionLabels<TRow>(
  rows: readonly TRow[],
  key: string,
  column: ColumnMetadata<TRow> | undefined
): string[] {
  const read = valueReader(key, column);
  const labels = rows.map((row) => dimensionLabel(read(row)));
  if (!column?.accessor) return labels;
  const shown = new Set([PIVOT_BLANK]);
  rows.forEach((row, index) => {
    const label = labels[index]!;
    if (!shown.has(label) && !showsNothing(column, row)) shown.add(label);
  });
  return labels.map((label) => (shown.has(label) ? label : PIVOT_BLANK));
}

/** One dimension value inside its parent, and the rows that carry it. */
interface PathNode {
  readonly label: string;
  /** The values from the outermost dimension down to this one. */
  readonly path: readonly string[];
  readonly key: string;
  /** Indexes into the rows. */
  readonly rows: number[];
  /** The next dimension's values, sorted. */
  readonly children: PathNode[];
}

/**
 * The distinct values of a set of dimensions as a tree, each level sorted
 * inside its parent. A row's labels are read once, and a path's key is built
 * once however many rows share it.
 */
function pathTree<TRow>(
  rows: readonly TRow[],
  dimensions: readonly string[],
  byKey: ReadonlyMap<string, ColumnMetadata<TRow>>
): PathNode {
  const root: PathNode = {
    label: "",
    path: [],
    key: pivotPathKey([]),
    rows: rows.map((_, index) => index),
    children: [],
  };
  const levels = dimensions.map((key) =>
    dimensionLabels(rows, key, byKey.get(key))
  );
  const inside = new Map<PathNode, Map<string, PathNode>>();
  rows.forEach((_, index) => {
    let node = root;
    for (const labels of levels) {
      let known = inside.get(node);
      if (!known) {
        known = new Map();
        inside.set(node, known);
      }
      const label = labels[index]!;
      let child = known.get(label);
      if (!child) {
        const path = [...node.path, label];
        child = {
          label,
          path,
          key: pivotPathKey(path),
          rows: [],
          children: [],
        };
        known.set(label, child);
        node.children.push(child);
      }
      child.rows.push(index);
      node = child;
    }
  });
  for (const node of inside.keys()) {
    node.children.sort((a, b) => compareValues(a.label, b.label));
  }
  return root;
}

/** The full paths of a tree, in order; with no dimensions, the root alone. */
function pathLeaves(node: PathNode, depth: number): PathNode[] {
  return depth === 0
    ? [node]
    : node.children.flatMap((child) => pathLeaves(child, depth - 1));
}

/** The column header tree under one node. */
function columnTreeOf(node: PathNode, measures: number): PivotColumnNode[] {
  return node.children.map((child) => {
    const children = columnTreeOf(child, measures);
    const span =
      children.length > 0
        ? children.reduce((sum, inner) => sum + inner.span, 0)
        : measures;
    return { label: child.label, path: child.path, span, children };
  });
}

/** Every rendered column, left to right. */
function columnLeavesOf(
  paths: readonly PathNode[],
  measures: readonly PivotMeasure[],
  grandTotals: boolean,
  hasColumnDimensions: boolean
): PivotColumnLeaf[] {
  const leaves: PivotColumnLeaf[] = [];
  for (const { path } of paths) {
    for (const measure of measures) {
      leaves.push({
        key: pivotLeafKey(path, measure.key),
        path,
        measure,
        total: false,
      });
    }
  }
  // A grand-total column only means something when the columns are split by
  // something; without dimensions it would repeat the only column there is.
  if (grandTotals && hasColumnDimensions) {
    for (const measure of measures) {
      leaves.push({
        key: pivotTotalLeafKey(measure.key),
        path: [],
        measure,
        total: true,
      });
    }
  }
  return leaves;
}

/**
 * A reader of one line's cells. Each measure is read once per row and kept
 * for every line that covers the row: its own, each subtotal above it and the
 * grand total. The covered values are then handed out by column number.
 */
function cellReader<TRow>(
  rows: readonly TRow[],
  columnPaths: readonly PathNode[],
  leaves: readonly PivotColumnLeaf[],
  measures: readonly PivotMeasure[],
  byKey: ReadonlyMap<string, ColumnMetadata<TRow>>,
  aggregators: ReadonlyMap<string, Aggregator> | undefined,
  format: PivotOptions<TRow>["format"]
): (covered: readonly number[]) => (DisplayValue | undefined)[] {
  const columnOf = new Uint32Array(rows.length);
  columnPaths.forEach((node, column) => {
    for (const index of node.rows) columnOf[index] = column;
  });
  const values = new Map(
    measures.map(({ key }) => [key, rows.map(valueReader(key, byKey.get(key)))])
  );
  const aggregates = measures.map((measure) =>
    aggregatorOf(measure, aggregators)
  );
  return (covered) => {
    // One list per column path and one for all of them, for each measure: an
    // aggregator of the host's own may reorder the list it is given.
    const lists = measures.map(({ key }) => {
      const read = values.get(key) ?? [];
      const byColumn = columnPaths.map((): AggregateOrderedValue[] => []);
      const all: AggregateOrderedValue[] = [];
      for (const index of covered) {
        const value = read[index];
        // A missing value is not a zero — the aggregator sees only what is
        // really there, the same rule the summary row follows.
        if (value === undefined || value === null) continue;
        byColumn[columnOf[index]!]!.push(value);
        all.push(value);
      }
      return { byColumn, all };
    });
    return leaves.map((leaf, position) => {
      const measure = position % measures.length;
      const { byColumn, all } = lists[measure]!;
      const result = aggregates[measure]!(
        leaf.total ? all : byColumn[Math.floor(position / measures.length)]!
      );
      return format ? format(result, leaf.measure) : result;
    });
  };
}

/**
 * Pivot rows into a table.
 *
 * @typeParam TRow - The row type.
 * @param rows - The rows to pivot. Filtering and searching happen upstream.
 * @param config - Which dimensions go where, and what each cell computes.
 * @param options - Columns for value resolution, formatting, collapse state.
 * @returns The column tree, the rendered columns and every body line.
 *
 * @public
 */
export function pivot<TRow>(
  rows: readonly TRow[],
  config: PivotConfig,
  options: PivotOptions<TRow> = {}
): PivotResult {
  const {
    columns,
    format,
    collapsed = new Set<string>(),
    aggregators,
  } = options;
  const byKey = new Map(columns?.map((column) => [column.key, column]));
  const subtotals = config.subtotals ?? true;
  const grandTotals = config.grandTotals ?? true;

  const columnRoot = pathTree(rows, config.columns, byKey);
  const columnPaths = pathLeaves(columnRoot, config.columns.length);
  const columnLeaves = columnLeavesOf(
    columnPaths,
    config.measures,
    grandTotals,
    config.columns.length > 0
  );
  const columnTree = columnTreeOf(columnRoot, config.measures.length);
  const cells = cellReader(
    rows,
    columnPaths,
    columnLeaves,
    config.measures,
    byKey,
    aggregators,
    format
  );
  const lineOf = (
    node: PathNode,
    depth: number,
    kind: PivotRowKind
  ): PivotRow => ({
    key: kind === "grandTotal" ? PIVOT_GRAND_TOTAL_KEY : node.key,
    path: node.path,
    depth,
    kind,
    label: node.label,
    cells: cells(node.rows),
    count: node.rows.length,
  });

  const rowRoot = pathTree(rows, config.rows, byKey);
  const body: PivotRow[] = [];
  // A group's subtotal comes before the lines it covers, and nothing at all
  // comes beneath a collapsed one. Only a subtotal carries a collapse key, so
  // a key that names a leaf has no effect: hiding a leaf would take its data
  // out of view with no subtotal standing in for it.
  const addLines = (node: PathNode, depth: number): void => {
    if (depth === config.rows.length) {
      body.push(lineOf(node, Math.max(depth - 1, 0), "leaf"));
      return;
    }
    if (depth > 0) {
      if (subtotals) body.push(lineOf(node, depth - 1, "subtotal"));
      if (collapsed.has(node.key)) return;
    }
    for (const child of node.children) addLines(child, depth + 1);
  };
  addLines(rowRoot, 0);
  if (grandTotals) body.push(lineOf(rowRoot, 0, "grandTotal"));

  return {
    columnTree,
    columnLeaves,
    rows: body,
    rowDepth: config.rows.length,
  };
}

const BUILT_IN_NAMES: readonly AggregateName[] = [
  "sum",
  "avg",
  "count",
  "min",
  "max",
];

function isBuiltInName(name: string): name is AggregateName {
  return (BUILT_IN_NAMES as readonly string[]).includes(name);
}

/** What an unknown name computes: nothing, the same as today. */
const unknownAggregator: Aggregator = () => undefined;

/**
 * The aggregator a measure names.
 *
 * A function is used as-is. A built-in name is re-derived here so this
 * entry never imports the aggregate module's table. Any other string is
 * a registration the caller passed in — or, if they did not, nothing.
 */
function aggregatorOf(
  measure: PivotMeasure,
  extras?: ReadonlyMap<string, Aggregator>
): Aggregator {
  if (typeof measure.agg !== "string") return measure.agg;
  if (isBuiltInName(measure.agg)) return builtInAggregator(measure.agg);
  return extras?.get(measure.agg) ?? unknownAggregator;
}

/**
 * The built-in aggregators, by name.
 *
 * Re-derived here rather than imported from the aggregate module's private
 * table: the pivot entry is optional and must not drag anything extra into
 * the base bundle for tables that never pivot.
 */
function builtInAggregator(name: AggregateName): Aggregator {
  return (values) => {
    if (name === "count") return values.length;
    const numbers = summableNumbers(values);
    // Nothing summable is no value, not a zero: a missing budget is not $0.
    if (numbers.length === 0) return undefined;
    switch (name) {
      case "sum":
        return sum(numbers);
      case "avg":
        return sum(numbers) / numbers.length;
      case "min":
        return numbers.reduce(
          (lowest, value) => Math.min(lowest, value),
          Infinity
        );
      case "max":
        return numbers.reduce(
          (highest, value) => Math.max(highest, value),
          -Infinity
        );
    }
  };
}

/** The values that are actually numbers, in the aggregate module's sense. */
function summableNumbers(values: readonly AggregateOrderedValue[]): number[] {
  const numbers: number[] = [];
  for (const value of values) {
    if (typeof value === "number") {
      if (Number.isFinite(value)) numbers.push(value);
      continue;
    }
    if (typeof value !== "string" || value.trim() === "") continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) numbers.push(parsed);
  }
  return numbers;
}

const sum = (numbers: readonly number[]): number =>
  numbers.reduce((total, n) => total + n, 0);

export type { CellEditor } from "../editing/cellEditing";
export type { ColumnFilter } from "../filters/filterDefs";
export type {
  CellProps,
  ColumnFooterContext,
  ColumnGroupShow,
  ColumnHeaderContext,
} from "../types";
