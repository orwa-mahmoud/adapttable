/**
 * The table engine — `@adapttable/core/engine`.
 *
 * The constructors a host uses to create a table, and the types those
 * constructors return. Formula, pivot, the export writers and the editing
 * session stay on their own entries. Every name here is also exported from
 * `@adapttable/core`, from the same source module.
 *
 * @packageDocumentation
 */
export { createBasicTableEngine } from "./engine/basicTableEngine";
export {
  cellSortValue,
  cellValue,
  resolveColumnPath,
} from "./engine/cellValue";
export {
  createTableEngine,
  type CreateTableEngineOptions,
} from "./engine/createTableEngine";
export {
  createNeutralTable,
  type NeutralTable,
  type NeutralTableBinding,
  revisionToken,
} from "./engine/neutralTable";
export { engineSearchText } from "./engine/searchText";

/**
 * Member types the signatures above hand back. Already public on
 * `@adapttable/core`; this entry names them so a consumer of `/engine` can
 * name the parts of what it returns. The incremental cache functions stay
 * off this door.
 */
export { FILTER_TYPES } from "./filters/filterDefs";
export type * from "./signatureTypes";

// Types this entry's own signatures hand back.
export type { ExtraEntry } from "./binding";
export type { GroupedFlatEntry } from "./index";
export type { RowGroupRef } from "./index";
export type { RowGroupLevel } from "./index";
