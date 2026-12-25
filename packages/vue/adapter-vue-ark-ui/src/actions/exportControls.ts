import {
  type ActionButton,
  exportPanelSlots,
  type ExportSlots,
} from "@adapttable/vue/adapter";
import { ProgressRange, ProgressRoot, ProgressTrack } from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { arkButton } from "../controls/basic";

export const arkActionButton = ({ label, attrs, icon }: ActionButton) =>
  arkButton(attrs, [icon, label]);

export const arkExportControls = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots =>
  exportPanelSlots(names, {
    button: arkButton,
    spinnerClass: "adapttable-ark-ui-spinner",
    bar: ({ progress, label, className }) =>
      h(
        ProgressRoot,
        {
          class: "adapttable-ark-ui-progress-root",
          max: 100,
          modelValue: progress ?? null,
        },
        {
          // Ark's track is the progress bar: it carries the role and the
          // value, so it carries the part and the name.
          default: () =>
            h(
              ProgressTrack,
              {
                "data-adapttable-part": "export-progress-bar",
                class: ["adapttable-ark-ui-progress", className],
                "aria-label": label,
              },
              {
                default: () =>
                  h(ProgressRange, {
                    class: "adapttable-ark-ui-progress-indicator",
                  }),
              }
            ),
        }
      ),
    link: (attrs, content) => h(ark.a, attrs, { default: content }),
  });
