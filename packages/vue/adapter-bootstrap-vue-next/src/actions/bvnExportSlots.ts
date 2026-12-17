import type { ExportSlots } from "@adapttable/vue/adapter";
import { BLink, BProgress, BSpinner } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import { BvnCard } from "../presentation/BvnCard";
export const bvnExportSlots = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots => ({
  Button: ({ attrs, label, icon }) =>
    bvnButton(attrs, [
      attrs["aria-busy"] === true
        ? h(BSpinner, {
            small: true,
            "data-adapttable-part": "export-spinner",
            class: names.exportSpinner,
          })
        : icon,
      label,
    ]),
  Surface: (props) =>
    h(
      BvnCard,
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
            ? h(BProgress, {
                "data-adapttable-part": "export-progress-bar",
                class: names.exportProgressBar,
                // An unknown amount of work fills the bar and animates it.
                value: props.progress ?? 100,
                max: 100,
                striped: props.progress === undefined,
                animated: props.progress === undefined,
                showProgress: props.progress !== undefined,
                "aria-label": props.progressLabel,
                "aria-valuenow": props.progress,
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
                ? bvnButton(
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
                  BLink,
                  {
                    "data-adapttable-part": "export-progress-download",
                    class: names.exportProgressDownload,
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
