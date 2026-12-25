import {
  type ActionButton,
  exportPanelSlots,
  type ExportSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { headlessButton } from "../controls/basic";
import { HeadlessPrimitive } from "../controls/primitive";

export const headlessActionButton = ({ label, attrs, icon }: ActionButton) =>
  headlessButton(attrs, [icon, label]);

export const headlessExportControls = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots =>
  exportPanelSlots(names, {
    button: headlessButton,
    spinnerClass: "at-headless-spinner",
    bar: ({ progress, label, className }) =>
      h(
        HeadlessPrimitive,
        {
          as: "div",
          role: "progressbar",
          "data-adapttable-part": "export-progress-bar",
          class: ["at-headless-progress", className],
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": progress,
          "aria-label": label,
          "data-state": progress === undefined ? "indeterminate" : "loading",
        },
        {
          default: () =>
            h("div", {
              class: "at-headless-progress-indicator",
              style: {
                inlineSize: progress === undefined ? "40%" : `${progress}%`,
              },
            }),
        }
      ),
    link: (attrs, content) =>
      h(HeadlessPrimitive, { as: "a", ...attrs }, { default: content }),
  });
