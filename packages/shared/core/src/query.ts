/**
 * The query model, without React — `@adapttable/core/query`.
 *
 * Everything the table puts in a URL has to be read back somewhere, and that
 * somewhere is not always a browser. A shared link arrives at a Next.js route
 * handler, a Remix loader, an Express endpoint — processes that have no DOM,
 * often no React, and no business loading a table engine to decode a query
 * string.
 *
 * So the parts of the model that are pure — the parameter names and page-size
 * limits, the filter operators, the AND/OR filter-tree encoding, the list,
 * pivot, group-aggregate and formula-column encodings, the writer of a whole
 * query, and the types that describe them — are exported here as well, from an entry that imports
 * nothing. No
 * hooks, no components, no `"use client"` boundary: this file is the one place
 * in the package a backend can import and stay a backend.
 *
 * Every name here is also exported from `@adapttable/core`,
 * `@adapttable/core/pivot` or `@adapttable/core/formula`, from the same source
 * module. This entry is a narrower door onto the same room, not a second copy
 * of it — the encoding a server reads is byte-for-byte the encoding the table
 * wrote.
 *
 * Reading a formula column here yields its TEXT. Nothing in this entry parses
 * or evaluates one, which is what makes it safe to decode a link somebody else
 * sent.
 *
 * ```ts
 * import { parseFilterTree, isFilterGroup } from "@adapttable/core/query";
 *
 * const tree = parseFilterTree(new URL(request.url).searchParams.get("ft"));
 * ```
 *
 * For a parser that also validates against an allowlist of columns, use
 * `@adapttable/server` — it is built on this entry.
 *
 * @packageDocumentation
 */

export { DEFAULT_LIMIT, MAX_LIMIT } from "./constants";
export { FILTER_TYPES, RANGE_SUFFIXES } from "./filters/filterDefs";
export {
  FILTER_TREE_PARAM,
  FILTER_TREE_VERSION,
  isActiveFilterTree,
  isFilterTreeConditionSet,
  parseFilterTree,
  parseStrictFilterTree,
  serializeFilterTree,
  settledFilterTree,
} from "./filters/filterTreeCodec";
export {
  DATE_OPS,
  type DateOp,
  FILTER_OP_SUFFIX,
  FILTER_TYPE_OPS,
  type FilterTypeOps,
  isListFilterOp,
  isValuelessFilterOp,
  NUMBER_OPS,
  parseDateOp,
  TEXT_OPS,
} from "./filters/operators";
export { parseRelativeToken } from "./filters/relativeDates";
export type { FormulaValue } from "./formula/evaluate";
export type { FormulaColumnSpec } from "./formula/formulaColumn";
export {
  deserializeFormulaColumns,
  serializeFormulaColumns,
} from "./formula/formulaUrlCodec";
export { parseGroupAggregateOverrides } from "./grouping/groupAggregateUrlCodec";
export type { PivotConfig, PivotMeasure } from "./pivot/pivotModel";
export {
  deserializePivot,
  deserializePivotState,
  type PivotUrlState,
  serializePivot,
  serializePivotState,
} from "./pivot/pivotUrlCodec";
export { isFilterGroup } from "./source/queryContract";
export { serializeTableQuery } from "./url/tableQueryCodec";
export {
  FILTER_PREFIX,
  PARAM_CURSOR,
  PARAM_GROUP_AGGREGATES,
  PARAM_GROUP_BY,
  PARAM_LIMIT,
  PARAM_PAGE,
  PARAM_PIVOT,
  PARAM_SEARCH,
  PARAM_SORT,
  PARAM_SORT_BY,
  PARAM_SORT_DIR,
} from "./url/urlParams";
export { splitListParam } from "./utils/listParam";
export { safeDecode } from "./utils/safeDecode";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnModel` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type { TableQuery } from "./contracts/query";
export {
  RELATIVE_NAMED,
  type RelativeDateToken,
} from "./filters/relativeDates";
export type { FormulaErrorCode } from "./formula/evaluate";
export type * from "./signatureTypes";
export type { QueryExtensions } from "./source/queryContract";
