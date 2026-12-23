/**
 * A whole table for binding unit tests. Not a product kit — not exported.
 * It runs the binding's own composition with the plainest drawing of every
 * region, so a test reaches real providers, stages and slots.
 */
"use no memo";

import type { ReactNode } from "react";

import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "../kit/tableComposition";

const KIT: KitTable = {
  Frame: ({ rootProps, rootRef, announcers, toolbar, bars, main, footers }) => (
    <div ref={rootRef} {...rootProps} data-adapttable-part="root">
      {announcers}
      {toolbar}
      {bars}
      {main}
      {footers}
    </div>
  ),
  toolbar: () => <div data-adapttable-part="toolbar" />,
  body: (view) => (
    <table>
      <tbody>
        {view.source.rows.map((row) => (
          <tr
            key={view.chrome.getRowId(row)}
            data-row-id={view.chrome.getRowId(row)}
          />
        ))}
      </tbody>
    </table>
  ),
  skeleton: () => <p data-adapttable-part="loading" />,
  empty: (labels) => <p data-adapttable-part="empty">{labels.noData}</p>,
  error: () => <p data-adapttable-part="error" />,
  footer: () => <div data-adapttable-part="footer" />,
};

/**
 * Mount a table through the binding's composition.
 *
 * @param incoming - The table's props, features unresolved.
 * @returns The table.
 */
export function TestTable<TRow>(
  incoming: Readonly<KitTableProps<TRow>>
): ReactNode {
  const props = useTableFeatures(incoming);
  return (
    <FeatureProviders props={props}>
      <TableComposition<TRow> props={props} kit={KIT} />
    </FeatureProviders>
  );
}
