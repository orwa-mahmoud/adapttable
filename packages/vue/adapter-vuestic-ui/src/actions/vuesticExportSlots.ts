import type { ExportSlots } from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaButton, VaProgressBar, VaProgressCircle } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { VuesticCard } from "../presentation/VuesticCard";
export const vuesticExportSlots = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots => ({
  Button: ({ attrs, label, icon }) =>
    vuesticButton(attrs, [
      attrs["aria-busy"] === true
        ? // Vuestic UI's own indeterminate progress circle is the spinner; the
          // button's busy state speaks, so the circle stays decorative.
          h(VaProgressCircle, {
            indeterminate: true,
            size: "1em",
            thickness: 0.15,
            color: "currentColor",
            "aria-hidden": "true",
            role: null,
            "aria-label": null,
            "data-adapttable-part": "export-spinner",
            class: names.exportSpinner,
          })
        : icon,
      label,
    ]),
  Surface: (props) =>
    h(
      VuesticCard,
      {
        attrs: {
          "data-adapttable-part": "export-progress-surface",
          class: names.exportProgress,
          role: "region",
          "aria-label": props.heading,
        },
      },
      {
        default: () => [
          h("h3", props.heading),
          props.status === "busy"
            ? h(VaProgressBar, {
                "data-adapttable-part": "export-progress-bar",
                class: names.exportProgressBar,
                modelValue: props.progress ?? 0,
                indeterminate: props.progress === undefined,
                showPercent: props.progress !== undefined,
                ariaLabel: props.progressLabel,
              })
            : null,
          props.message
            ? h(
                "p",
                {
                  "data-adapttable-part": "export-progress-message",
                  class: names.exportProgressMessage,
                },
                props.message
              )
            : null,
          props.error
            ? h(
                "p",
                {
                  role: "alert",
                  "data-adapttable-part": "export-progress-message",
                  class: names.exportProgressMessage,
                },
                props.error
              )
            : null,
          h("div", { "data-adapttable-part": "export-progress-actions" }, [
            ...(
              [
                ["cancel", props.cancel],
                ["retry", props.retry],
                ["dismiss", props.dismiss],
              ] as const
            ).map(([key, action]) =>
              action
                ? vuesticButton(
                    {
                      key,
                      type: "button",
                      "data-adapttable-part": `export-progress-${key}`,
                      class: names.exportProgressButton,
                      onClick: action.onAction,
                    },
                    action.label
                  )
                : null
            ),
            props.download
              ? h(
                  VaButton,
                  {
                    "data-adapttable-part": "export-progress-download",
                    class: names.exportProgressDownload,
                    preset: "plain",
                    href: props.download.url,
                    download: "",
                  },
                  { default: () => props.download?.label }
                )
              : null,
          ]),
        ],
      }
    ),
});
