import {
  type ActionButton,
  exportPanelSlots,
  type ExportSlots,
} from "@adapttable/vue/adapter";
import { Primitive, ProgressIndicator, ProgressRoot } from "reka-ui";
import { h } from "vue";

import { rekaButton } from "../controls/basic";

export const rekaActionButton = ({ label, attrs, icon }: ActionButton) =>
  rekaButton(attrs, [icon, label]);

export const rekaExportControls = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots =>
  exportPanelSlots(names, {
    button: rekaButton,
    spinnerClass: "at-reka-spinner",
    bar: ({ progress, label, className }) =>
      h(
        ProgressRoot,
        {
          "data-adapttable-part": "export-progress-bar",
          class: ["at-reka-progress", className],
          max: 100,
          modelValue: progress ?? null,
          "aria-label": label,
        },
        {
          default: () =>
            h(ProgressIndicator, {
              class: "at-reka-progress-indicator",
              style: {
                inlineSize: progress === undefined ? "40%" : `${progress}%`,
              },
            }),
        }
      ),
    link: (attrs, content) =>
      h(Primitive, { as: "a", ...attrs }, { default: content }),
  });
