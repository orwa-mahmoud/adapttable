import type { TableFeature } from "@adapttable/vue";
import {
  EXPORT_CONTROL,
  ExportChrome,
  extendFeature,
  slotRender,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticExportSlots } from "../actions/vuesticExportSlots";

/** An export feature, drawn with Vuestic UI's own export controls. */
export function withVuesticExport<TRow>(
  feature: TableFeature<TRow>
): TableFeature<TRow> {
  return extendFeature(feature, [
    slotRender(EXPORT_CONTROL, (props) =>
      h(ExportChrome, {
        ...props,
        slots: vuesticExportSlots(props.classNames),
      })
    ),
  ]);
}
