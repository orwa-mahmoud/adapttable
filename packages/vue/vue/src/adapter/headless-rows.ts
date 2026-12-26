/** Headless row projection shared by row features — off the plain table adapter first load. */
export type {
  HeadlessBodySlot,
  HeadlessRowsOptions,
} from "../rows/headlessRowsModel";
export {
  projectedRowHeight,
  projectedRowPinned,
  projectedRowSpans,
  projectHeadlessRows,
} from "../rows/headlessRowsModel";

/** Types the exports above hand back, nameable from this entry. */
export type { ExtraRow } from "../rows/extraRows";
export type * from "../signatureTypes";
