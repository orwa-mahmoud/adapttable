import { createElement } from "react";

import { exportCsv as coreExportCsv } from "../features/export-csv";
import { extendFeature, slotRender } from "../features/providers";
import {
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
} from "../features/slotKeys";
import type { AdapterFeatureComponent } from "./component";

/**
 * The CSV-export factory after a kit supplies its toolbar button.
 *
 * @public
 */
export type AdapterExportCsvFeature = typeof coreExportCsv;

/**
 * CSV export with a kit's own toolbar button.
 *
 * @param ExportCsvButton - The kit's export button.
 * @returns The kit's `exportCsv`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterExportCsvFeature(
  ExportCsvButton: AdapterFeatureComponent<ToolbarEntrySlotProps>
): AdapterExportCsvFeature {
  const renders = [
    slotRender(TOOLBAR_EXTRAS, (props) =>
      createElement(ExportCsvButton, props)
    ),
  ];
  const exportCsv = <TRow>(
    options: Parameters<typeof coreExportCsv<TRow>>[0] = true
  ) => extendFeature(coreExportCsv<TRow>(options), renders);
  return exportCsv as AdapterExportCsvFeature;
}
