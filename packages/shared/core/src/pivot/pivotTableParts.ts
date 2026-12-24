/**
 * A pivot laid out in the pieces a table's own props take: one column per
 * leaf, the body lines and their key, and the grand total as the footer row.
 *
 * A binding adds the one column it draws itself, the row header.
 */
import type { DisplayValue } from "../display";
import { PIVOT_LABELS } from "../labelGroups/pivotLabels";
import { resolveFeatureLabels } from "../labelGroups/tableLabels";
import type { TableLabels } from "../types";
import type { PivotField } from "./pivotConfigModel";
import type { PivotColumnLeaf, PivotResult, PivotRow } from "./pivotModel";
import { pivotRowCaption, pivotTableLayout } from "./pivotTableLayout";

const PIVOT_GROUPS = [PIVOT_LABELS] as const;

/**
 * One leaf column, as a table's column definition reads it.
 *
 * @typeParam TCell - What the binding puts in a cell.
 *
 * @public
 */
export interface PivotLeafColumn<TCell extends DisplayValue | undefined> {
  /** The column key. */
  readonly key: string;
  /** The measure caption. */
  readonly header: string;
  /** The header group. */
  readonly group: readonly string[] | undefined;
  /** The caption on a card, where no header group stands over it. */
  readonly mobileLabel: string;
  /** Figures line up at the end. */
  readonly align: "end";
  /** The line's value in this column. */
  readonly accessor: (row: PivotRow) => TCell;
  /**
   * The leaf the column renders, for a host that needs to know which measure
   * and which column path it is looking at.
   */
  readonly meta: { readonly pivotLeaf: PivotColumnLeaf };
}

/**
 * The parts of a pivot every binding hands its table unchanged.
 *
 * @typeParam TCell - What the binding puts in a cell.
 *
 * @public
 */
export interface PivotTableParts<TCell extends DisplayValue | undefined> {
  /** The row-header column's default header. */
  readonly rowHeaderLabel: string;
  /** A line's own caption, as text. */
  readonly caption: (row: PivotRow) => string;
  /** One column per leaf, in order. */
  readonly leafColumns: readonly PivotLeafColumn<TCell>[];
  /** The props the table takes as they are. */
  readonly table: {
    /** Every line except the grand total, which is the footer instead. */
    readonly rows: readonly PivotRow[];
    /** Row identity: the engine's own line key. */
    readonly rowKey: (row: PivotRow) => string;
    /** The grand-total line as the footer row, when the pivot has one. */
    readonly summaryRow: (() => Partial<Record<string, TCell>>) | undefined;
  };
}

/**
 * Lay a pivot out as the parts a table's props take.
 *
 * @typeParam TCell - What the binding puts in a cell.
 * @param result - What `pivot` (or `serverPivotResult`) returned.
 * @param options - The fields for the measure captions, and the labels.
 * @returns The parts.
 *
 * @public
 */
export function pivotTableParts<
  TCell extends DisplayValue | undefined = DisplayValue | undefined,
>(
  result: PivotResult,
  options: {
    readonly fields?: readonly PivotField[];
    readonly labels?: TableLabels;
  }
): PivotTableParts<TCell> {
  const labels = resolveFeatureLabels(options.labels, PIVOT_GROUPS);
  const layout = pivotTableLayout(result, { fields: options.fields, labels });
  const summaryCells = layout.summaryCells as
    Partial<Record<string, TCell>> | undefined;
  return {
    rowHeaderLabel: layout.rowHeaderLabel,
    caption: (row) => pivotRowCaption(row, labels),
    leafColumns: layout.leafColumns.map(
      ({ key, index, header, group, leaf }) => ({
        key,
        header,
        group,
        mobileLabel: [...(group ?? []), header].join(" / "),
        align: "end" as const,
        accessor: (row: PivotRow) => row.cells[index] as TCell,
        meta: { pivotLeaf: leaf },
      })
    ),
    table: {
      rows: layout.rows,
      rowKey: (row) => row.key,
      summaryRow: summaryCells && (() => summaryCells),
    },
  };
}
