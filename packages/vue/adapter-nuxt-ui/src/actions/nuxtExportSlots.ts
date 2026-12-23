import "./nuxtExport.css";

import type { DataTableClassNames, ExportSlots } from "@adapttable/vue/adapter";
import UIcon from "@nuxt/ui/components/Icon.vue";
import { h } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";
import type { NuxtLeadingSlot } from "../controls/types";
import NuxtExportProgress from "./NuxtExportProgress.vue";

export function nuxtExportSlots(names: DataTableClassNames = {}): ExportSlots {
  return {
    Button: ({ attrs, label, icon }) => {
      const busy = attrs["aria-busy"] === true;
      // A busy button is the kit's loading button: the spinner takes its size
      // and its turn from the button's own theme.
      return h(
        NuxtButton,
        { attrs: busy ? { ...attrs, loading: true } : attrs },
        {
          leading: ({ ui }: NuxtLeadingSlot) =>
            busy
              ? h(UIcon, {
                  name: "i-lucide-loader-circle",
                  "data-adapttable-part": "export-spinner",
                  "aria-hidden": true,
                  class: ui.leadingIcon({ class: names.exportSpinner }),
                })
              : null,
          default: () => [busy ? null : icon, label],
        }
      );
    },
    Surface: (control) => h(NuxtExportProgress, { control, names }),
  };
}
