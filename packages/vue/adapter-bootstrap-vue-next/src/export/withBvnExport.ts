import type { TableFeature } from "@adapttable/vue";
import {
  EXPORT_CONTROL,
  ExportChrome,
  extendFeature,
  slotRender,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnExportSlots } from "../actions/bvnExportSlots";

/** An export feature, drawn with BootstrapVue Next's own export controls. */
export function withBvnExport<TRow>(
  feature: TableFeature<TRow>
): TableFeature<TRow> {
  return extendFeature(feature, [
    slotRender(EXPORT_CONTROL, (props) =>
      h(ExportChrome, {
        ...props,
        slots: bvnExportSlots(props.classNames),
      })
    ),
  ]);
}
