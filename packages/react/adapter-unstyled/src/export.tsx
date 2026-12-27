import { createAdapterExportCsvFeature } from "@adapttable/react/adapter";

import { ExportCsvButton } from "./components/toolbarExtras";

// The options type travels with the factory, as it does on every other kit.
export type {
  ExportCsvOptions,
  StaticExportCsvOptions,
} from "@adapttable/react/features";

/**
 * CSV export of the current view, with the unstyled kit's own toolbar button.
 *
 * @public
 */
export const exportCsv =
  /* @__PURE__ */ createAdapterExportCsvFeature(ExportCsvButton);
